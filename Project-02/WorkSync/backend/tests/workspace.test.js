import { beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";

const {
  workspaceFindOneMock,
  workspaceMemberFindOneMock,
  workspaceMemberUpdateManyMock,
  invitationUpdateManyMock,
  createActivityLogMock,
} = vi.hoisted(() => ({
  workspaceFindOneMock: vi.fn(),
  workspaceMemberFindOneMock: vi.fn(),
  workspaceMemberUpdateManyMock: vi.fn(),
  invitationUpdateManyMock: vi.fn(),
  createActivityLogMock: vi.fn(),
}));

vi.mock("../src/models/Workspace.js", () => ({
  default: {
    findOne: workspaceFindOneMock,
  },
}));

vi.mock("../src/models/WorkspaceMember.js", () => ({
  default: {
    findOne: workspaceMemberFindOneMock,
    updateMany: workspaceMemberUpdateManyMock,
  },
}));

vi.mock("../src/models/Invitation.js", () => ({
  default: {
    updateMany: invitationUpdateManyMock,
  },
}));

vi.mock("../src/services/activityLogService.js", () => ({
  createActivityLog: createActivityLogMock,
}));

vi.mock("../src/services/notificationService.js", () => ({
  createNotification: vi.fn(),
}));

import workspaceService from "../src/services/workspaceService.js";

describe("Workspace deletion", () => {
  const workspaceId = new mongoose.Types.ObjectId();
  const userId = new mongoose.Types.ObjectId();

  let session;
  let workspace;
  let ownerMembership;

  beforeEach(() => {
    vi.clearAllMocks();

    session = {
      withTransaction: vi.fn(async (callback) => callback()),
      endSession: vi.fn().mockResolvedValue(undefined),
    };

    vi.spyOn(mongoose, "startSession").mockResolvedValue(session);

    workspace = {
      _id: workspaceId,
      name: "Test Workspace",
      owner: {
        equals: vi.fn((id) => id.toString() === userId.toString()),
      },
      status: "active",
      save: vi.fn().mockResolvedValue(undefined),
    };

    ownerMembership = {
      _id: new mongoose.Types.ObjectId(),
      workspace: workspaceId,
      user: userId,
      role: "owner",
      status: "active",
    };

    workspaceFindOneMock.mockReturnValue({
      session: vi.fn().mockResolvedValue(workspace),
    });

    workspaceMemberFindOneMock.mockReturnValue({
      session: vi.fn().mockResolvedValue(ownerMembership),
    });

    workspaceMemberUpdateManyMock.mockResolvedValue({
      acknowledged: true,
      modifiedCount: 2,
    });

    invitationUpdateManyMock.mockResolvedValue({
      acknowledged: true,
      modifiedCount: 1,
    });

    createActivityLogMock.mockResolvedValue(undefined);
  });

  it("deletes the workspace and cleans up memberships and invitations", async () => {
    const result = await workspaceService.deleteWorkspace(workspaceId, userId);

    expect(result).toBe(workspace);
    expect(workspace.status).toBe("deleted");

    expect(workspace.save).toHaveBeenCalledWith({ session });

    expect(workspaceMemberUpdateManyMock).toHaveBeenCalledWith(
      {
        workspace: workspaceId,
        status: "active",
      },
      {
        $set: {
          status: "removed",
        },
      },
      { session },
    );

    expect(invitationUpdateManyMock).toHaveBeenCalledWith(
      {
        workspace: workspaceId,
        status: "pending",
      },
      {
        $set: {
          status: "revoked",
        },
      },
      { session },
    );

    expect(session.withTransaction).toHaveBeenCalledOnce();

    expect(createActivityLogMock).toHaveBeenCalledWith(
      expect.objectContaining({
        workspaceId,
        actorId: userId,
        action: "workspace.deleted",
        entityType: "workspace",
      }),
    );

    expect(session.endSession).toHaveBeenCalledOnce();
  });

  it("rejects deletion by a non-owner", async () => {
    workspace.owner.equals.mockReturnValue(false);

    await expect(
      workspaceService.deleteWorkspace(workspaceId, userId),
    ).rejects.toMatchObject({
      statusCode: 403,
      message: "Only the workspace owner can delete this workspace.",
    });

    expect(workspace.save).not.toHaveBeenCalled();
    expect(workspaceMemberUpdateManyMock).not.toHaveBeenCalled();
    expect(invitationUpdateManyMock).not.toHaveBeenCalled();
    expect(createActivityLogMock).not.toHaveBeenCalled();
    expect(session.endSession).toHaveBeenCalledOnce();
  });

  it("returns 404 when the workspace is unavailable", async () => {
    workspaceFindOneMock.mockReturnValue({
      session: vi.fn().mockResolvedValue(null),
    });

    await expect(
      workspaceService.deleteWorkspace(workspaceId, userId),
    ).rejects.toMatchObject({
      statusCode: 404,
      message: "Workspace not found.",
    });

    expect(workspaceMemberFindOneMock).not.toHaveBeenCalled();
    expect(workspaceMemberUpdateManyMock).not.toHaveBeenCalled();
    expect(invitationUpdateManyMock).not.toHaveBeenCalled();
    expect(createActivityLogMock).not.toHaveBeenCalled();
    expect(session.endSession).toHaveBeenCalledOnce();
  });

  it("does not record deletion activity when transaction cleanup fails", async () => {
    invitationUpdateManyMock.mockRejectedValue(
      new Error("Invitation cleanup failed"),
    );

    await expect(
      workspaceService.deleteWorkspace(workspaceId, userId),
    ).rejects.toThrow("Invitation cleanup failed");

    expect(session.withTransaction).toHaveBeenCalledOnce();
    expect(createActivityLogMock).not.toHaveBeenCalled();
    expect(session.endSession).toHaveBeenCalledOnce();
  });
});
