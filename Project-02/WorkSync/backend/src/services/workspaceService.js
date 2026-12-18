import mongoose from "mongoose";

import Workspace from "../models/Workspace.js";
import WorkspaceMember from "../models/WorkspaceMember.js";
import Invitation from "../models/Invitation.js";

import { createNotification } from "./notificationService.js";
import { NOTIFICATION_TYPES } from "../constants/notifications.js";

import ApiError from "../utils/ApiError.js";
import generateSlug from "../utils/generateSlug.js";
import { createActivityLog } from "./activityLogService.js";

// Record activity without interrupting the main workspace operation.
const recordWorkspaceActivity = async (activityData) => {
  try {
    await createActivityLog(activityData);
  } catch (error) {
    console.error("Failed to record workspace activity.");
  }
};

const getActiveWorkspaceMembership = async (workspaceId, userId) => {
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

const createWorkspace = async (userId, { name, description = "" }) => {
  const session = await mongoose.startSession();

  try {
    let createdWorkspace;

    await session.withTransaction(async () => {
      const baseSlug = generateSlug(name);
      let slug = baseSlug;
      let counter = 1;

      while (await Workspace.exists({ slug }).session(session)) {
        slug = `${baseSlug}-${counter}`;
        counter += 1;
      }

      const [workspace] = await Workspace.create(
        [{ name, slug, description, owner: userId }],
        { session },
      );

      await WorkspaceMember.create(
        [
          {
            workspace: workspace._id,
            user: userId,
            role: "owner",
            status: "active",
          },
        ],
        { session },
      );

      createdWorkspace = workspace;
    });

    await recordWorkspaceActivity({
      workspaceId: createdWorkspace._id,
      actorId: userId,
      action: "workspace.created",
      entityType: "workspace",
      entityId: createdWorkspace._id,
      description: `Created the workspace "${createdWorkspace.name}".`,
    });

    return createdWorkspace;
  } finally {
    await session.endSession();
  }
};

const getUserWorkspaces = async (userId) => {
  const memberships = await WorkspaceMember.find({
    user: userId,
    status: "active",
  })
    .populate({
      path: "workspace",
      match: { status: "active" },
      populate: {
        path: "owner",
        select: "name email avatar",
      },
    })
    .sort({ createdAt: -1 });

  const activeWorkspaces = memberships.filter(
    (membership) => membership.workspace,
  );

  if (activeWorkspaces.length === 0) {
    return [];
  }

  const workspaceIds = activeWorkspaces.map(
    (membership) => membership.workspace._id,
  );

  const memberCounts = await WorkspaceMember.aggregate([
    {
      $match: {
        workspace: { $in: workspaceIds },
        status: "active",
      },
    },
    {
      $group: {
        _id: "$workspace",
        memberCount: { $sum: 1 },
      },
    },
  ]);

  const memberCountMap = new Map(
    memberCounts.map((item) => [item._id.toString(), item.memberCount]),
  );

  return activeWorkspaces.map((membership) => ({
    ...membership.workspace.toObject(),
    membershipRole: membership.role,
    joinedAt: membership.joinedAt,
    memberCount: memberCountMap.get(membership.workspace._id.toString()) || 0,
  }));
};

const getUniqueWorkspaceMemberCount = async (userId) => {
  const memberships = await WorkspaceMember.find({
    user: userId,
    status: "active",
  }).populate({
    path: "workspace",
    match: { status: "active" },
    select: "_id",
  });

  const workspaceIds = memberships
    .filter((membership) => membership.workspace)
    .map((membership) => membership.workspace._id);

  if (workspaceIds.length === 0) {
    return { uniqueMemberCount: 0 };
  }

  const uniqueUsers = await WorkspaceMember.distinct("user", {
    workspace: { $in: workspaceIds },
    status: "active",
  });

  return {
    uniqueMemberCount: uniqueUsers.length,
  };
};

const getWorkspaceById = async (workspaceId, userId) => {
  const { workspace, membership } = await getActiveWorkspaceMembership(
    workspaceId,
    userId,
  );

  await workspace.populate("owner", "name email avatar");

  return {
    ...workspace.toObject(),
    membershipRole: membership.role,
  };
};

const updateWorkspace = async (workspaceId, userId, updateData) => {
  const { workspace, membership } = await getActiveWorkspaceMembership(
    workspaceId,
    userId,
  );

  if (!["owner", "admin"].includes(membership.role)) {
    throw new ApiError(
      403,
      "Only workspace owners and admins can update workspace settings.",
    );
  }

  const changedFields = [];

  if (updateData.name && workspace.name !== updateData.name) {
    workspace.name = updateData.name;
    changedFields.push("name");

    const baseSlug = generateSlug(updateData.name);
    let slug = baseSlug;
    let counter = 1;

    while (
      await Workspace.exists({
        slug,
        _id: { $ne: workspace._id },
      })
    ) {
      slug = `${baseSlug}-${counter}`;
      counter += 1;
    }

    workspace.slug = slug;
  }

  if (
    updateData.description !== undefined &&
    workspace.description !== updateData.description
  ) {
    workspace.description = updateData.description;
    changedFields.push("description");
  }

  if (
    updateData.settings?.visibility &&
    workspace.settings.visibility !== updateData.settings.visibility
  ) {
    workspace.settings.visibility = updateData.settings.visibility;
    changedFields.push("settings.visibility");
  }

  await workspace.save();

  if (changedFields.length > 0) {
    await recordWorkspaceActivity({
      workspaceId: workspace._id,
      actorId: userId,
      action: "workspace.updated",
      entityType: "workspace",
      entityId: workspace._id,
      description: `Updated the workspace "${workspace.name}".`,
      metadata: {
        changedFields,
      },
    });
  }

  return workspace;
};

const deleteWorkspace = async (workspaceId, userId) => {
  const session = await mongoose.startSession();

  let deletedWorkspace;

  try {
    await session.withTransaction(async () => {
      const workspace = await Workspace.findOne({
        _id: workspaceId,
        status: "active",
      }).session(session);

      if (!workspace) {
        throw new ApiError(404, "Workspace not found.");
      }

      const ownerMembership = await WorkspaceMember.findOne({
        workspace: workspaceId,
        user: userId,
        status: "active",
        role: "owner",
      }).session(session);

      if (!ownerMembership || !workspace.owner.equals(userId)) {
        throw new ApiError(
          403,
          "Only the workspace owner can delete this workspace.",
        );
      }

      workspace.status = "deleted";
      await workspace.save({ session });

      await WorkspaceMember.updateMany(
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

      await Invitation.updateMany(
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

      deletedWorkspace = workspace;
    });

    await recordWorkspaceActivity({
      workspaceId: deletedWorkspace._id,
      actorId: userId,
      action: "workspace.deleted",
      entityType: "workspace",
      entityId: deletedWorkspace._id,
      description: `Deleted the workspace "${deletedWorkspace.name}".`,
    });

    return deletedWorkspace;
  } finally {
    await session.endSession();
  }
};

// Get all active members of a workspace.
const getWorkspaceMembers = async (workspaceId, userId) => {
  await getActiveWorkspaceMembership(workspaceId, userId);

  return WorkspaceMember.find({
    workspace: workspaceId,
    status: "active",
  })
    .populate("user", "name email avatar")
    .sort({ joinedAt: 1 });
};

// Update a workspace member's role.
const updateWorkspaceMemberRole = async (
  workspaceId,
  memberId,
  userId,
  newRole,
) => {
  const { workspace, membership: actor } = await getActiveWorkspaceMembership(
    workspaceId,
    userId,
  );

  const target = await WorkspaceMember.findOne({
    _id: memberId,
    workspace: workspaceId,
    status: "active",
  });

  if (!target) {
    throw new ApiError(404, "Workspace member not found.");
  }

  if (target.role === "owner" || target.user.equals(workspace.owner)) {
    throw new ApiError(403, "The workspace owner's role cannot be changed.");
  }

  if (actor.role === "admin" && target.role !== "member") {
    throw new ApiError(403, "Admins can only manage regular members.");
  }

  if (!["owner", "admin"].includes(actor.role)) {
    throw new ApiError(
      403,
      "You do not have permission to change member roles.",
    );
  }

  const previousRole = target.role;

  if (previousRole === newRole) {
    return target.populate("user", "name email avatar");
  }

  target.role = newRole;
  await target.save();

  await recordWorkspaceActivity({
    workspaceId: workspace._id,
    actorId: userId,
    action: "workspace.member_role_updated",
    entityType: "member",
    entityId: target._id,
    description: "Updated a workspace member's role.",
    metadata: {
      memberId: target.user,
      previousRole,
      newRole,
    },
  });

  if (!target.user.equals(userId)) {
    try {
      await createNotification({
        recipient: target.user,
        sender: userId,
        workspace: workspace._id,
        type: NOTIFICATION_TYPES.WORKSPACE_ROLE_UPDATED,
        title: "Workspace role updated",
        message: `Your workspace role changed from ${previousRole} to ${newRole}.`,
        link: `/workspaces/${workspace._id}`,
        metadata: {
          previousRole,
          newRole,
        },
      });
    } catch (error) {
      console.error("Failed to create workspace role notification.");
    }
  }

  return target.populate("user", "name email avatar");
};

// Remove a member from a workspace.
const removeWorkspaceMember = async (workspaceId, memberId, userId) => {
  const { workspace, membership: actor } = await getActiveWorkspaceMembership(
    workspaceId,
    userId,
  );

  const target = await WorkspaceMember.findOne({
    _id: memberId,
    workspace: workspaceId,
    status: "active",
  });

  if (!target) {
    throw new ApiError(404, "Workspace member not found.");
  }

  if (target.role === "owner" || target.user.equals(workspace.owner)) {
    throw new ApiError(403, "The workspace owner cannot be removed.");
  }

  if (actor.role === "admin" && target.role !== "member") {
    throw new ApiError(403, "Admins can only remove regular members.");
  }

  if (!["owner", "admin"].includes(actor.role)) {
    throw new ApiError(
      403,
      "You do not have permission to remove workspace members.",
    );
  }

  const removedUserId = target.user;
  const removedRole = target.role;

  target.status = "removed";
  await target.save();

  await recordWorkspaceActivity({
    workspaceId: workspace._id,
    actorId: userId,
    action: "workspace.member_removed",
    entityType: "member",
    entityId: target._id,
    description: "Removed a member from the workspace.",
    metadata: {
      memberId: removedUserId,
      role: removedRole,
    },
  });

  if (!removedUserId.equals(userId)) {
    try {
      await createNotification({
        recipient: removedUserId,
        sender: userId,
        workspace: workspace._id,
        type: NOTIFICATION_TYPES.WORKSPACE_MEMBER_REMOVED,
        title: "Removed from workspace",
        message: `Your membership in "${workspace.name}" has been removed.`,
        link: `/workspaces/${workspace._id}`,
        metadata: {
          previousRole: removedRole,
          memberId: removedUserId,
        },
      });
    } catch (error) {
      console.error("Failed to create workspace removal notification.");
    }
  }

  return target;
};

const workspaceService = {
  createWorkspace,
  getUserWorkspaces,
  getUniqueWorkspaceMemberCount,
  getWorkspaceById,
  updateWorkspace,
  deleteWorkspace,
  getWorkspaceMembers,
  updateWorkspaceMemberRole,
  removeWorkspaceMember,
};

export default workspaceService;
