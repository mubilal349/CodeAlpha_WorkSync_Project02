import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  workspaceFindOneMock,
  workspaceMemberFindOneMock,
  userFindOneMock,
  userFindByIdMock,
  invitationFindOneMock,
  invitationCreateMock,
  invitationDeleteOneMock,
  sendEmailMock,
} = vi.hoisted(() => ({
  workspaceFindOneMock: vi.fn(),
  workspaceMemberFindOneMock: vi.fn(),
  userFindOneMock: vi.fn(),
  userFindByIdMock: vi.fn(),
  invitationFindOneMock: vi.fn(),
  invitationCreateMock: vi.fn(),
  invitationDeleteOneMock: vi.fn(),
  sendEmailMock: vi.fn(),
}));

vi.mock("../src/models/Workspace.js", () => ({
  default: { findOne: workspaceFindOneMock },
}));

vi.mock("../src/models/WorkspaceMember.js", () => ({
  default: { findOne: workspaceMemberFindOneMock },
}));

vi.mock("../src/models/User.js", () => ({
  default: {
    findOne: userFindOneMock,
    findById: userFindByIdMock,
  },
}));

vi.mock("../src/models/Invitation.js", () => ({
  default: {
    findOne: invitationFindOneMock,
    create: invitationCreateMock,
    deleteOne: invitationDeleteOneMock,
  },
}));

vi.mock("../src/services/emailService.js", () => ({
  default: { sendEmail: sendEmailMock },
}));

vi.mock("../src/services/activityLogService.js", () => ({
  createActivityLog: vi.fn(),
}));

vi.mock("../src/services/notificationService.js", () => ({
  createNotification: vi.fn(),
}));

import invitationService from "../src/services/invitationService.js";

describe("Workspace invitation email delivery", () => {
  const workspaceId = "workspace-123";
  const userId = "owner-123";

  let workspace;
  let membership;
  let inviter;
  let invitation;

  beforeEach(() => {
    vi.resetAllMocks();

    workspace = {
      _id: workspaceId,
      name: "Product Development",
    };

    membership = {
      role: "owner",
    };

    inviter = {
      _id: userId,
      name: "Workspace Owner",
      email: "owner@example.com",
    };

    invitation = {
      _id: "invitation-123",
      email: "member@example.com",
      role: "member",
      status: "pending",
      toObject: vi.fn(() => ({
        _id: "invitation-123",
        email: "member@example.com",
        role: "member",
        status: "pending",
        tokenHash: "private-hash",
      })),
    };

    workspaceFindOneMock.mockResolvedValue(workspace);

    // Default membership result is stable across every test.
    workspaceMemberFindOneMock.mockResolvedValue(membership);

    userFindOneMock.mockReturnValue({
      select: vi.fn().mockResolvedValue(null),
    });

    userFindByIdMock.mockResolvedValue(inviter);

    invitationFindOneMock.mockResolvedValue(null);
    invitationCreateMock.mockResolvedValue(invitation);

    invitationDeleteOneMock.mockResolvedValue({
      acknowledged: true,
      deletedCount: 1,
    });

    sendEmailMock.mockResolvedValue({
      id: "email-123",
    });
  });

  it("creates an invitation and sends an email with a secure link", async () => {
    const result = await invitationService.createInvitation(
      workspaceId,
      userId,
      {
        email: " MEMBER@EXAMPLE.COM ",
        role: "member",
      },
    );

    expect(result.emailSent).toBe(true);
    expect(result.invitation.email).toBe("member@example.com");
    expect(result.invitation.tokenHash).toBeUndefined();
    expect(result.invitationToken).toBeUndefined();

    expect(invitationCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "member@example.com",
        role: "member",
        invitedBy: userId,
        tokenHash: expect.any(String),
        expiresAt: expect.any(Date),
      }),
    );

    const email = sendEmailMock.mock.calls[0][0];

    expect(email.to).toBe("member@example.com");
    expect(email.subject).toContain("Product Development");
    expect(email.text).toContain("/accept-invitation?token=");
    expect(email.html).toContain("Accept Invitation");
    expect(email.html).toContain("Workspace Owner");
    expect(email.html).toContain("Product Development");
    expect(email.html).not.toContain("private-hash");

    expect(invitationDeleteOneMock).not.toHaveBeenCalled();
  });

  it("removes the pending invitation if email delivery fails", async () => {
    sendEmailMock.mockRejectedValue(new Error("Email delivery failed"));

    await expect(
      invitationService.createInvitation(workspaceId, userId, {
        email: "member@example.com",
        role: "member",
      }),
    ).rejects.toThrow("Email delivery failed");

    expect(invitationDeleteOneMock).toHaveBeenCalledWith({
      _id: invitation._id,
    });
  });

  it("rejects invitations from regular members", async () => {
    membership.role = "member";

    await expect(
      invitationService.createInvitation(workspaceId, userId, {
        email: "member@example.com",
        role: "member",
      }),
    ).rejects.toMatchObject({
      statusCode: 403,
    });

    expect(invitationCreateMock).not.toHaveBeenCalled();
    expect(sendEmailMock).not.toHaveBeenCalled();
  });

  it("prevents admins from inviting other admins", async () => {
    membership.role = "admin";

    await expect(
      invitationService.createInvitation(workspaceId, userId, {
        email: "member@example.com",
        role: "admin",
      }),
    ).rejects.toMatchObject({
      statusCode: 403,
    });

    expect(invitationCreateMock).not.toHaveBeenCalled();
    expect(sendEmailMock).not.toHaveBeenCalled();
  });

  it("rejects an invitation when an active membership already exists", async () => {
    userFindOneMock.mockReturnValue({
      select: vi.fn().mockResolvedValue({
        _id: "existing-user",
      }),
    });

    workspaceMemberFindOneMock
      .mockReset()
      .mockResolvedValueOnce(membership)
      .mockResolvedValueOnce({
        status: "active",
      });

    await expect(
      invitationService.createInvitation(workspaceId, userId, {
        email: "member@example.com",
        role: "member",
      }),
    ).rejects.toMatchObject({
      statusCode: 409,
    });

    expect(invitationCreateMock).not.toHaveBeenCalled();
    expect(sendEmailMock).not.toHaveBeenCalled();
  });
});
