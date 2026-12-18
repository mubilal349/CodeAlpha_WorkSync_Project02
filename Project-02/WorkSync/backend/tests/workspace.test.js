import { beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";

const {
  workspaceFindOneMock,
  workspaceExistsMock,
  workspaceMemberFindOneMock,
  workspaceMemberFindMock,
  workspaceMemberDistinctMock,
  workspaceMemberUpdateManyMock,
  invitationUpdateManyMock,
  createActivityLogMock,
} = vi.hoisted(() => ({
  workspaceFindOneMock: vi.fn(),
  workspaceExistsMock: vi.fn(),
  workspaceMemberFindOneMock: vi.fn(),
  workspaceMemberFindMock: vi.fn(),
  workspaceMemberDistinctMock: vi.fn(),
  workspaceMemberUpdateManyMock: vi.fn(),
  invitationUpdateManyMock: vi.fn(),
  createActivityLogMock: vi.fn(),
}));

vi.mock("../src/models/Workspace.js", () => ({
  default: {
    findOne: workspaceFindOneMock,
    exists: workspaceExistsMock,
  },
}));

vi.mock("../src/models/WorkspaceMember.js", () => ({
  default: {
    find: workspaceMemberFindMock,
    findOne: workspaceMemberFindOneMock,
    distinct: workspaceMemberDistinctMock,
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

describe("Workspace settings", () => {
  const workspaceId = new mongoose.Types.ObjectId();
  const userId = new mongoose.Types.ObjectId();

  let workspace;
  let membership;

  beforeEach(() => {
    vi.clearAllMocks();

    workspace = {
      _id: workspaceId,
      name: "Original Workspace",
      slug: "original-workspace",
      description: "Original description",
      owner: userId,
      settings: {
        visibility: "private",
      },
      save: vi.fn().mockResolvedValue(undefined),
    };

    membership = {
      workspace: workspaceId,
      user: userId,
      role: "owner",
      status: "active",
    };

    workspaceFindOneMock.mockResolvedValue(workspace);
    workspaceMemberFindOneMock.mockResolvedValue(membership);
    workspaceExistsMock.mockResolvedValue(false);
    createActivityLogMock.mockResolvedValue(undefined);
  });

  it("allows the owner to update workspace details and visibility", async () => {
    const result = await workspaceService.updateWorkspace(workspaceId, userId, {
      name: "Updated Workspace",
      description: "Updated description",
      settings: {
        visibility: "public",
      },
    });

    expect(result).toBe(workspace);
    expect(workspace.name).toBe("Updated Workspace");
    expect(workspace.slug).toBe("updated-workspace");
    expect(workspace.description).toBe("Updated description");
    expect(workspace.settings.visibility).toBe("public");

    expect(workspace.save).toHaveBeenCalledOnce();

    expect(workspaceExistsMock).toHaveBeenCalledWith({
      slug: "updated-workspace",
      _id: { $ne: workspaceId },
    });

    expect(createActivityLogMock).toHaveBeenCalledWith(
      expect.objectContaining({
        workspaceId,
        actorId: userId,
        action: "workspace.updated",
        entityType: "workspace",
        metadata: {
          changedFields: ["name", "description", "settings.visibility"],
        },
      }),
    );
  });

  it("allows an admin to update workspace settings", async () => {
    membership.role = "admin";

    const result = await workspaceService.updateWorkspace(workspaceId, userId, {
      description: "Admin updated description",
    });

    expect(result).toBe(workspace);
    expect(workspace.description).toBe("Admin updated description");
    expect(workspace.save).toHaveBeenCalledOnce();

    expect(createActivityLogMock).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "workspace.updated",
        metadata: {
          changedFields: ["description"],
        },
      }),
    );
  });

  it("rejects workspace updates by regular members", async () => {
    membership.role = "member";

    await expect(
      workspaceService.updateWorkspace(workspaceId, userId, {
        name: "Unauthorized Update",
      }),
    ).rejects.toMatchObject({
      statusCode: 403,
      message:
        "Only workspace owners and admins can update workspace settings.",
    });

    expect(workspace.save).not.toHaveBeenCalled();
    expect(workspaceExistsMock).not.toHaveBeenCalled();
    expect(createActivityLogMock).not.toHaveBeenCalled();
  });

  it("generates a unique slug when the requested slug already exists", async () => {
    workspaceExistsMock
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false);

    await workspaceService.updateWorkspace(workspaceId, userId, {
      name: "Updated Workspace",
    });

    expect(workspace.slug).toBe("updated-workspace-1");

    expect(workspaceExistsMock).toHaveBeenNthCalledWith(1, {
      slug: "updated-workspace",
      _id: { $ne: workspaceId },
    });

    expect(workspaceExistsMock).toHaveBeenNthCalledWith(2, {
      slug: "updated-workspace-1",
      _id: { $ne: workspaceId },
    });
  });

  it("does not record activity when workspace values are unchanged", async () => {
    const result = await workspaceService.updateWorkspace(workspaceId, userId, {
      name: "Original Workspace",
      description: "Original description",
      settings: {
        visibility: "private",
      },
    });

    expect(result).toBe(workspace);
    expect(workspace.save).toHaveBeenCalledOnce();
    expect(workspaceExistsMock).not.toHaveBeenCalled();
    expect(createActivityLogMock).not.toHaveBeenCalled();
  });

  it("returns 404 when the workspace does not exist", async () => {
    workspaceFindOneMock.mockResolvedValue(null);

    await expect(
      workspaceService.updateWorkspace(workspaceId, userId, {
        name: "Updated Workspace",
      }),
    ).rejects.toMatchObject({
      statusCode: 404,
      message: "Workspace not found.",
    });

    expect(workspaceMemberFindOneMock).not.toHaveBeenCalled();
    expect(workspace.save).not.toHaveBeenCalled();
    expect(createActivityLogMock).not.toHaveBeenCalled();
  });

  it("rejects updates when the user has no active workspace membership", async () => {
    workspaceMemberFindOneMock.mockResolvedValue(null);

    await expect(
      workspaceService.updateWorkspace(workspaceId, userId, {
        description: "Unauthorized description",
      }),
    ).rejects.toMatchObject({
      statusCode: 403,
      message: "You do not have access to this workspace.",
    });

    expect(workspace.save).not.toHaveBeenCalled();
    expect(createActivityLogMock).not.toHaveBeenCalled();
  });
});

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

describe("Unique workspace member count", () => {
  const userId = new mongoose.Types.ObjectId();
  const workspaceOneId = new mongoose.Types.ObjectId();
  const workspaceTwoId = new mongoose.Types.ObjectId();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("counts each active user only once across multiple active workspaces", async () => {
    const memberships = [
      { workspace: { _id: workspaceOneId } },
      { workspace: { _id: workspaceTwoId } },
    ];

    const populateMock = vi.fn().mockResolvedValue(memberships);

    workspaceMemberFindMock.mockReturnValue({
      populate: populateMock,
    });

    // Owner and accepted members, with one member appearing in both workspaces.
    const uniqueUsers = [
      new mongoose.Types.ObjectId(),
      new mongoose.Types.ObjectId(),
    ];

    workspaceMemberDistinctMock.mockResolvedValue(uniqueUsers);

    const result = await workspaceService.getUniqueWorkspaceMemberCount(userId);

    expect(result).toEqual({
      uniqueMemberCount: 2,
    });

    expect(workspaceMemberFindMock).toHaveBeenCalledWith({
      user: userId,
      status: "active",
    });

    expect(populateMock).toHaveBeenCalledWith({
      path: "workspace",
      match: { status: "active" },
      select: "_id",
    });

    expect(workspaceMemberDistinctMock).toHaveBeenCalledWith("user", {
      workspace: {
        $in: [workspaceOneId, workspaceTwoId],
      },
      status: "active",
    });
  });

  it("returns zero when the user has no active workspaces", async () => {
    const populateMock = vi.fn().mockResolvedValue([]);

    workspaceMemberFindMock.mockReturnValue({
      populate: populateMock,
    });

    const result = await workspaceService.getUniqueWorkspaceMemberCount(userId);

    expect(result).toEqual({
      uniqueMemberCount: 0,
    });

    expect(workspaceMemberFindMock).toHaveBeenCalledWith({
      user: userId,
      status: "active",
    });

    expect(workspaceMemberDistinctMock).not.toHaveBeenCalled();
  });

  it("excludes inactive workspaces and inactive memberships from the count query", async () => {
    const populateMock = vi
      .fn()
      .mockResolvedValue([{ workspace: { _id: workspaceOneId } }]);

    workspaceMemberFindMock.mockReturnValue({
      populate: populateMock,
    });

    workspaceMemberDistinctMock.mockResolvedValue([
      new mongoose.Types.ObjectId(),
    ]);

    const result = await workspaceService.getUniqueWorkspaceMemberCount(userId);

    expect(result).toEqual({
      uniqueMemberCount: 1,
    });

    expect(workspaceMemberFindMock).toHaveBeenCalledWith({
      user: userId,
      status: "active",
    });

    expect(populateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        match: { status: "active" },
      }),
    );

    expect(workspaceMemberDistinctMock).toHaveBeenCalledWith(
      "user",
      expect.objectContaining({
        workspace: { $in: [workspaceOneId] },
        status: "active",
      }),
    );
  });
});
