import mongoose from "mongoose";

import Workspace from "../models/Workspace.js";
import WorkspaceMember from "../models/WorkspaceMember.js";

import ApiError from "../utils/ApiError.js";
import generateSlug from "../utils/generateSlug.js";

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
        [
          {
            name,
            slug,
            description,
            owner: userId,
          },
        ],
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

  return memberships
    .filter((membership) => membership.workspace)
    .map((membership) => ({
      ...membership.workspace.toObject(),
      membershipRole: membership.role,
      joinedAt: membership.joinedAt,
    }));
};

const getWorkspaceById = async (workspaceId, userId) => {
  const membership = await WorkspaceMember.findOne({
    workspace: workspaceId,
    user: userId,
    status: "active",
  });

  if (!membership) {
    throw new ApiError(403, "You do not have access to this workspace.");
  }

  const workspace = await Workspace.findOne({
    _id: workspaceId,
    status: "active",
  }).populate("owner", "name email avatar");

  if (!workspace) {
    throw new ApiError(404, "Workspace not found.");
  }

  return {
    ...workspace.toObject(),
    membershipRole: membership.role,
  };
};

const updateWorkspace = async (workspaceId, userId, updateData) => {
  const membership = await WorkspaceMember.findOne({
    workspace: workspaceId,
    user: userId,
    status: "active",
  });

  if (!membership) {
    throw new ApiError(403, "You do not have access to this workspace.");
  }

  if (!["owner", "admin"].includes(membership.role)) {
    throw new ApiError(
      403,
      "Only workspace owners and admins can update workspace settings.",
    );
  }

  const workspace = await Workspace.findOne({
    _id: workspaceId,
    status: "active",
  });

  if (!workspace) {
    throw new ApiError(404, "Workspace not found.");
  }

  if (updateData.name) {
    workspace.name = updateData.name;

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

  if (updateData.description !== undefined) {
    workspace.description = updateData.description;
  }

  if (updateData.settings?.visibility) {
    workspace.settings.visibility = updateData.settings.visibility;
  }

  await workspace.save();

  return workspace;
};

const deleteWorkspace = async (workspaceId, userId) => {
  const membership = await WorkspaceMember.findOne({
    workspace: workspaceId,
    user: userId,
    status: "active",
  });

  if (!membership) {
    throw new ApiError(403, "You do not have access to this workspace.");
  }

  if (membership.role !== "owner") {
    throw new ApiError(
      403,
      "Only the workspace owner can delete this workspace.",
    );
  }

  const workspace = await Workspace.findOne({
    _id: workspaceId,
    status: "active",
  });

  if (!workspace) {
    throw new ApiError(404, "Workspace not found.");
  }

  workspace.status = "deleted";
  await workspace.save();

  return workspace;
};

const workspaceService = {
  createWorkspace,
  getUserWorkspaces,
  getWorkspaceById,
  updateWorkspace,
  deleteWorkspace,
};

export default workspaceService;
