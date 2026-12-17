import mongoose from "mongoose";
import { createHash, randomBytes } from "node:crypto";

import Invitation from "../models/Invitation.js";
import Workspace from "../models/Workspace.js";
import WorkspaceMember from "../models/WorkspaceMember.js";
import User from "../models/User.js";

import { createNotification } from "./notificationService.js";
import { NOTIFICATION_TYPES } from "../constants/notifications.js";
import { createActivityLog } from "./activityLogService.js";
import emailService from "./emailService.js";

import { env } from "../config/env.js";
import ApiError from "../utils/ApiError.js";

const INVITATION_EXPIRY_DAYS = 7;

const recordInvitationActivity = async (activityData) => {
  try {
    await createActivityLog(activityData);
  } catch {
    console.error("Failed to record invitation activity.");
  }
};

const generateInvitationToken = () => randomBytes(32).toString("hex");

const hashInvitationToken = (token) =>
  createHash("sha256").update(token).digest("hex");

const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });

const isDuplicateKeyError = (error) => error?.code === 11000;

const getWorkspaceAccess = async (workspaceId, userId) => {
  const workspace = await Workspace.findOne({
    _id: workspaceId,
    status: "active",
  });

  if (!workspace) {
    throw new ApiError(404, "Workspace not found.");
  }

  const membership = await WorkspaceMember.findOne({
    workspace: workspaceId,
    user: userId,
    status: "active",
  });

  if (!membership) {
    throw new ApiError(403, "You do not have access to this workspace.");
  }

  return { workspace, membership };
};

const sendInvitationEmail = async ({
  email,
  workspace,
  inviter,
  role,
  token,
}) => {
  const invitationUrl =
    `${env.CLIENT_URL.replace(/\/+$/, "")}` +
    `/accept-invitation?token=${encodeURIComponent(token)}`;

  const safeWorkspaceName = escapeHtml(workspace.name);
  const safeInviterName = escapeHtml(inviter.name);
  const safeRole = escapeHtml(role);

  await emailService.sendEmail({
    to: email,
    subject: `You're invited to join ${workspace.name} on WorkSync`,
    text: [
      `Hello,`,
      "",
      `${inviter.name} has invited you to join "${workspace.name}" on WorkSync.`,
      `Your assigned role is: ${role}.`,
      "",
      `Accept your invitation: ${invitationUrl}`,
      "",
      `This invitation expires in ${INVITATION_EXPIRY_DAYS} days.`,
      "If you were not expecting this invitation, you can ignore this email.",
      "",
      "WorkSync - Better teamwork, together.",
    ].join("\n"),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1f2937;">
        <h2>You're invited to WorkSync!</h2>

        <p>Hello,</p>

        <p>
          <strong>${safeInviterName}</strong> has invited you to join
          <strong>${safeWorkspaceName}</strong>.
        </p>

        <p>Your assigned workspace role is <strong>${safeRole}</strong>.</p>

        <p>
          <a
            href="${invitationUrl}"
            style="display: inline-block; padding: 12px 20px; background: #2563eb; color: #ffffff; text-decoration: none; border-radius: 6px;"
          >
            Accept Invitation
          </a>
        </p>

        <p>This invitation expires in ${INVITATION_EXPIRY_DAYS} days.</p>

        <p>
          If you were not expecting this invitation, you can safely ignore
          this email.
        </p>

        <p>WorkSync - Better teamwork, together.</p>
      </div>
    `,
  });
};

// Create a workspace invitation and deliver it by email.
const createInvitation = async (
  workspaceId,
  userId,
  { email, role = "member" },
) => {
  const { workspace, membership } = await getWorkspaceAccess(
    workspaceId,
    userId,
  );

  if (!["owner", "admin"].includes(membership.role)) {
    throw new ApiError(
      403,
      "Only workspace owners and admins can invite members.",
    );
  }

  if (membership.role === "admin" && role !== "member") {
    throw new ApiError(
      403,
      "Workspace admins can only invite regular members.",
    );
  }

  const normalizedEmail = email.toLowerCase().trim();

  const existingUser = await User.findOne({
    email: normalizedEmail,
  }).select("_id");

  if (existingUser) {
    const existingMembership = await WorkspaceMember.findOne({
      workspace: workspaceId,
      user: existingUser._id,
    });

    if (existingMembership?.status === "active") {
      throw new ApiError(409, "This user is already a workspace member.");
    }

    if (existingMembership?.status === "suspended") {
      throw new ApiError(403, "This user's workspace membership is suspended.");
    }
  }

  const existingInvitation = await Invitation.findOne({
    workspace: workspaceId,
    email: normalizedEmail,
    status: "pending",
  });

  if (existingInvitation) {
    if (existingInvitation.expiresAt > new Date()) {
      throw new ApiError(
        409,
        "A pending invitation already exists for this email.",
      );
    }

    existingInvitation.status = "expired";
    await existingInvitation.save();
  }

  const inviter = await User.findById(userId);

  if (!inviter) {
    throw new ApiError(404, "Inviting user account not found.");
  }

  const token = generateInvitationToken();
  const tokenHash = hashInvitationToken(token);

  const expiresAt = new Date(
    Date.now() + INVITATION_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
  );

  let invitation;

  try {
    invitation = await Invitation.create({
      workspace: workspaceId,
      email: normalizedEmail,
      role,
      tokenHash,
      invitedBy: userId,
      expiresAt,
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new ApiError(
        409,
        "A pending invitation already exists for this email.",
      );
    }

    throw error;
  }

  try {
    await sendInvitationEmail({
      email: normalizedEmail,
      workspace,
      inviter,
      role,
      token,
    });
  } catch (error) {
    // Do not leave an unusable pending invitation.
    try {
      await Invitation.deleteOne({ _id: invitation._id });
    } catch {
      console.error("Failed to clean up an undelivered invitation.");
    }

    throw error;
  }

  const invitationData = invitation.toObject();
  delete invitationData.tokenHash;

  return {
    invitation: invitationData,
    emailSent: true,
  };
};

// Get pending invitations belonging to a workspace.
const getWorkspaceInvitations = async (workspaceId, userId) => {
  const { membership } = await getWorkspaceAccess(workspaceId, userId);

  if (!["owner", "admin"].includes(membership.role)) {
    throw new ApiError(
      403,
      "Only workspace owners and admins can view invitations.",
    );
  }

  return Invitation.find({
    workspace: workspaceId,
    status: "pending",
    expiresAt: { $gt: new Date() },
  })
    .select("-tokenHash")
    .populate("invitedBy", "name email avatar")
    .sort({ createdAt: -1 });
};

// Accept an invitation.
const acceptInvitation = async (userId, userEmail, token) => {
  const normalizedEmail = userEmail.toLowerCase().trim();
  const tokenHash = hashInvitationToken(token);

  const invitation = await Invitation.findOne({
    tokenHash,
    status: "pending",
  });

  if (!invitation) {
    throw new ApiError(404, "Invitation is invalid or is no longer available.");
  }

  if (invitation.expiresAt <= new Date()) {
    invitation.status = "expired";
    await invitation.save();

    throw new ApiError(410, "This invitation has expired.");
  }

  if (invitation.email !== normalizedEmail) {
    throw new ApiError(
      403,
      "This invitation belongs to a different email address.",
    );
  }

  const session = await mongoose.startSession();

  try {
    let acceptedMembership;
    let acceptedWorkspaceId;
    let acceptedRole;
    let acceptedWorkspaceName;
    let acceptedInviterId;

    await session.withTransaction(async () => {
      const currentInvitation = await Invitation.findOneAndUpdate(
        {
          _id: invitation._id,
          status: "pending",
          expiresAt: { $gt: new Date() },
        },
        {
          $set: {
            status: "accepted",
            acceptedAt: new Date(),
          },
        },
        {
          new: true,
          session,
        },
      );

      if (!currentInvitation) {
        throw new ApiError(
          409,
          "This invitation has already been used or has expired.",
        );
      }

      const workspace = await Workspace.findOne({
        _id: currentInvitation.workspace,
        status: "active",
      }).session(session);

      if (!workspace) {
        throw new ApiError(
          404,
          "The invited workspace is no longer available.",
        );
      }

      let member = await WorkspaceMember.findOne({
        workspace: currentInvitation.workspace,
        user: userId,
      }).session(session);

      if (member?.status === "active") {
        throw new ApiError(409, "You are already a member of this workspace.");
      }

      if (member?.status === "suspended") {
        throw new ApiError(403, "Your workspace membership is suspended.");
      }

      if (member) {
        member.role = currentInvitation.role;
        member.status = "active";
        member.joinedAt = new Date();

        await member.save({ session });
      } else {
        const [newMembership] = await WorkspaceMember.create(
          [
            {
              workspace: currentInvitation.workspace,
              user: userId,
              role: currentInvitation.role,
              status: "active",
              invitedBy: currentInvitation.invitedBy,
              joinedAt: new Date(),
            },
          ],
          { session },
        );

        member = newMembership;
      }

      acceptedMembership = member;
      acceptedWorkspaceId = workspace._id;
      acceptedWorkspaceName = workspace.name;
      acceptedRole = currentInvitation.role;
      acceptedInviterId = currentInvitation.invitedBy;
    });

    await recordInvitationActivity({
      workspaceId: acceptedWorkspaceId,
      actorId: userId,
      action: "workspace.member_added",
      entityType: "member",
      entityId: acceptedMembership._id,
      description: `A new member joined the workspace "${acceptedWorkspaceName}".`,
      metadata: {
        memberId: userId,
        role: acceptedRole,
        invitedBy: acceptedInviterId,
      },
    });

    const inviterId = acceptedInviterId?.toString();

    if (inviterId && inviterId !== userId.toString()) {
      try {
        await createNotification({
          recipient: inviterId,
          sender: userId,
          workspace: acceptedWorkspaceId,
          type: NOTIFICATION_TYPES.WORKSPACE_MEMBER_ADDED,
          title: "Workspace invitation accepted",
          message: `A new member joined "${acceptedWorkspaceName}".`,
          link: `/workspaces/${acceptedWorkspaceId}`,
          metadata: {
            memberId: userId,
            role: acceptedRole,
          },
        });
      } catch {
        console.error("Failed to create invitation acceptance notification.");
      }
    }

    return acceptedMembership;
  } finally {
    await session.endSession();
  }
};

// Revoke a pending workspace invitation.
const revokeInvitation = async (workspaceId, invitationId, userId) => {
  const { membership } = await getWorkspaceAccess(workspaceId, userId);

  if (!["owner", "admin"].includes(membership.role)) {
    throw new ApiError(
      403,
      "You do not have permission to revoke invitations.",
    );
  }

  const invitation = await Invitation.findOne({
    _id: invitationId,
    workspace: workspaceId,
    status: "pending",
  });

  if (!invitation) {
    throw new ApiError(404, "Pending invitation not found.");
  }

  invitation.status = "revoked";
  await invitation.save();

  return invitation;
};

const invitationService = {
  createInvitation,
  getWorkspaceInvitations,
  acceptInvitation,
  revokeInvitation,
};

export default invitationService;
