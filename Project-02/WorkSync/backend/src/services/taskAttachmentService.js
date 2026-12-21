import { Readable } from "node:stream";
import { extname } from "node:path";
import mongoose from "mongoose";

import Task from "../models/Task.js";
import TaskAttachment from "../models/TaskAttachment.js";
import Project from "../models/Project.js";
import ProjectMember from "../models/ProjectMember.js";
import Workspace from "../models/Workspace.js";
import WorkspaceMember from "../models/WorkspaceMember.js";

import { cloudinary, cloudinaryConfigured } from "../config/cloudinary.js";
import ApiError from "../utils/ApiError.js";

const ATTACHMENT_FOLDER = "worksync/task-attachments";

const getProjectAccess = async (workspaceId, projectId, userId) => {
  const workspace = await Workspace.findOne({
    _id: workspaceId,
    status: "active",
  });

  if (!workspace) {
    throw new ApiError(404, "Workspace not found.");
  }

  const workspaceMembership = await WorkspaceMember.findOne({
    workspace: workspaceId,
    user: userId,
    status: "active",
  });

  if (!workspaceMembership) {
    throw new ApiError(403, "You do not have access to this workspace.");
  }

  const project = await Project.findOne({
    _id: projectId,
    workspace: workspaceId,
  });

  if (!project) {
    throw new ApiError(404, "Project not found.");
  }

  const existingProjectMembership = await ProjectMember.findOne({
    project: projectId,
    user: userId,
  });

  const projectMembership =
    existingProjectMembership?.status === "active"
      ? existingProjectMembership
      : null;

  const hasWorkspaceAdminAccess = ["owner", "admin"].includes(
    workspaceMembership.role,
  );

  if (
    existingProjectMembership?.status === "removed" &&
    !hasWorkspaceAdminAccess
  ) {
    throw new ApiError(403, "You no longer have access to this project.");
  }

  if (
    !projectMembership &&
    !hasWorkspaceAdminAccess &&
    project.visibility !== "workspace"
  ) {
    throw new ApiError(403, "You do not have access to this project.");
  }

  return {
    projectMembership,
    hasWorkspaceAdminAccess,
  };
};

const getActiveTask = async (workspaceId, projectId, taskId) => {
  const task = await Task.findOne({
    _id: taskId,
    workspace: workspaceId,
    project: projectId,
    isArchived: false,
  });

  if (!task) {
    throw new ApiError(404, "Task not found or has been archived.");
  }

  return task;
};

const ensureCloudinaryConfigured = () => {
  if (!cloudinaryConfigured) {
    throw new ApiError(
      503,
      "Task attachment uploads are currently unavailable.",
    );
  }
};

const getResourceType = (mimeType) => {
  return mimeType.startsWith("image/") ? "image" : "raw";
};

const uploadToCloudinary = (file) => {
  const resourceType = getResourceType(file.mimetype);

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: ATTACHMENT_FOLDER,
        resource_type: resourceType,
        use_filename: true,
        unique_filename: true,
        overwrite: false,
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }

        resolve({
          ...result,
          resource_type: resourceType,
        });
      },
    );

    Readable.from(file.buffer).pipe(uploadStream);
  });
};

const deleteCloudinaryFile = async (publicId, resourceType) => {
  if (!publicId) return;

  if (!cloudinaryConfigured) {
    throw new ApiError(
      503,
      "File storage is currently unavailable. Please try again later.",
    );
  }

  try {
    return await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
      invalidate: true,
    });
  } catch (error) {
    console.error("Cloudinary attachment deletion failed:", error.message);

    throw new ApiError(502, "Failed to remove the attachment from storage.");
  }
};

const uploadTaskAttachment = async (
  workspaceId,
  projectId,
  taskId,
  userId,
  file,
) => {
  if (!file) {
    throw new ApiError(400, "Please select a file to upload.");
  }

  const access = await getProjectAccess(workspaceId, projectId, userId);

  if (!access.projectMembership && !access.hasWorkspaceAdminAccess) {
    throw new ApiError(
      403,
      "You do not have permission to upload attachments to this task.",
    );
  }

  const task = await getActiveTask(workspaceId, projectId, taskId);

  ensureCloudinaryConfigured();

  let uploadedFile;

  try {
    uploadedFile = await uploadToCloudinary(file);

    const attachment = await TaskAttachment.create({
      workspace: workspaceId,
      project: projectId,
      task: task._id,
      uploadedBy: userId,
      originalName: file.originalname,
      publicId: uploadedFile.public_id,
      secureUrl: uploadedFile.secure_url,
      resourceType: uploadedFile.resource_type,
      format:
        uploadedFile.format ||
        extname(file.originalname).slice(1).toLowerCase() ||
        "bin",
      mimeType: file.mimetype,
      size: file.size,
    });

    return await TaskAttachment.findById(attachment._id).populate(
      "uploadedBy",
      "name email avatar",
    );
  } catch (error) {
    if (uploadedFile?.public_id) {
      try {
        await deleteCloudinaryFile(
          uploadedFile.public_id,
          uploadedFile.resource_type,
        );
      } catch (cleanupError) {
        console.error(
          "Failed to clean up uploaded attachment:",
          cleanupError.message,
        );
      }
    }

    if (error instanceof ApiError) {
      throw error;
    }

    console.error("Task attachment upload failed:", error.message);

    throw new ApiError(500, "Failed to upload task attachment.");
  }
};

const getTaskAttachments = async (workspaceId, projectId, taskId, userId) => {
  await getProjectAccess(workspaceId, projectId, userId);

  await getActiveTask(workspaceId, projectId, taskId);

  return TaskAttachment.find({
    workspace: workspaceId,
    project: projectId,
    task: taskId,
  })
    .populate("uploadedBy", "name email avatar")
    .sort({ createdAt: -1, _id: -1 });
};

const deleteTaskAttachment = async (
  workspaceId,
  projectId,
  taskId,
  attachmentId,
  userId,
) => {
  if (!mongoose.isValidObjectId(attachmentId)) {
    throw new ApiError(400, "Invalid attachment ID.");
  }

  const access = await getProjectAccess(workspaceId, projectId, userId);

  await getActiveTask(workspaceId, projectId, taskId);

  const attachment = await TaskAttachment.findOne({
    _id: attachmentId,
    workspace: workspaceId,
    project: projectId,
    task: taskId,
  });

  if (!attachment) {
    throw new ApiError(404, "Attachment not found.");
  }

  const isUploader = attachment.uploadedBy.toString() === userId.toString();

  if (!isUploader && !access.hasWorkspaceAdminAccess) {
    throw new ApiError(
      403,
      "You do not have permission to delete this attachment.",
    );
  }

  await deleteCloudinaryFile(attachment.publicId, attachment.resourceType);

  await TaskAttachment.deleteOne({
    _id: attachment._id,
    workspace: workspaceId,
    project: projectId,
    task: taskId,
  });

  return {
    attachmentId: attachment._id,
    deleted: true,
  };
};

const taskAttachmentService = {
  uploadTaskAttachment,
  getTaskAttachments,
  deleteTaskAttachment,
};

export default taskAttachmentService;
