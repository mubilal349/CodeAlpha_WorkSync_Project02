import { beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";

const {
  uploadStreamMock,
  cloudinaryDestroyMock,
  taskAttachmentCreateMock,
  taskAttachmentFindByIdMock,
  taskAttachmentFindMock,
  taskAttachmentFindOneMock,
  taskAttachmentDeleteOneMock,
  workspaceFindOneMock,
  workspaceMemberFindOneMock,
  projectFindOneMock,
  projectMemberFindOneMock,
  taskFindOneMock,
} = vi.hoisted(() => ({
  uploadStreamMock: vi.fn(),
  cloudinaryDestroyMock: vi.fn(),
  taskAttachmentCreateMock: vi.fn(),
  taskAttachmentFindByIdMock: vi.fn(),
  taskAttachmentFindMock: vi.fn(),
  taskAttachmentFindOneMock: vi.fn(),
  taskAttachmentDeleteOneMock: vi.fn(),
  workspaceFindOneMock: vi.fn(),
  workspaceMemberFindOneMock: vi.fn(),
  projectFindOneMock: vi.fn(),
  projectMemberFindOneMock: vi.fn(),
  taskFindOneMock: vi.fn(),
}));

vi.mock("../src/config/cloudinary.js", () => ({
  cloudinary: {
    uploader: {
      upload_stream: uploadStreamMock,
      destroy: cloudinaryDestroyMock,
    },
  },
  cloudinaryConfigured: true,
}));

vi.mock("../src/models/TaskAttachment.js", () => ({
  default: {
    create: taskAttachmentCreateMock,
    findById: taskAttachmentFindByIdMock,
    find: taskAttachmentFindMock,
    findOne: taskAttachmentFindOneMock,
    deleteOne: taskAttachmentDeleteOneMock,
  },
}));

vi.mock("../src/models/Task.js", () => ({
  default: {
    findOne: taskFindOneMock,
  },
}));

vi.mock("../src/models/Workspace.js", () => ({
  default: {
    findOne: workspaceFindOneMock,
  },
}));

vi.mock("../src/models/WorkspaceMember.js", () => ({
  default: {
    findOne: workspaceMemberFindOneMock,
  },
}));

vi.mock("../src/models/Project.js", () => ({
  default: {
    findOne: projectFindOneMock,
  },
}));

vi.mock("../src/models/ProjectMember.js", () => ({
  default: {
    findOne: projectMemberFindOneMock,
  },
}));

import taskAttachmentService from "../src/services/taskAttachmentService.js";

const createQuery = (value) => {
  const query = {
    populate: vi.fn(() => query),
    sort: vi.fn(() => query),

    then(resolve, reject) {
      return Promise.resolve(value).then(resolve, reject);
    },
  };

  return query;
};

describe("Task Attachment Service", () => {
  let workspaceId;
  let projectId;
  let taskId;
  let userId;
  let otherUserId;
  let attachmentId;

  let attachment;
  let file;

  beforeEach(() => {
    vi.clearAllMocks();

    workspaceId = new mongoose.Types.ObjectId();
    projectId = new mongoose.Types.ObjectId();
    taskId = new mongoose.Types.ObjectId();
    userId = new mongoose.Types.ObjectId();
    otherUserId = new mongoose.Types.ObjectId();
    attachmentId = new mongoose.Types.ObjectId();

    attachment = {
      _id: attachmentId,
      workspace: workspaceId,
      project: projectId,
      task: taskId,
      uploadedBy: userId,
      originalName: "requirements.pdf",
      publicId: "worksync/task-attachments/requirements",
      secureUrl: "https://res.cloudinary.com/demo/raw/upload/requirements.pdf",
      resourceType: "raw",
      format: "pdf",
      mimeType: "application/pdf",
      size: 2048,
    };

    file = {
      originalname: "requirements.pdf",
      mimetype: "application/pdf",
      buffer: Buffer.from("test attachment"),
      size: 2048,
    };

    workspaceFindOneMock.mockResolvedValue({
      _id: workspaceId,
      status: "active",
    });

    workspaceMemberFindOneMock.mockResolvedValue({
      workspace: workspaceId,
      user: userId,
      role: "member",
      status: "active",
    });

    projectFindOneMock.mockResolvedValue({
      _id: projectId,
      workspace: workspaceId,
      visibility: "private",
    });

    projectMemberFindOneMock.mockResolvedValue({
      project: projectId,
      user: userId,
      status: "active",
    });

    taskFindOneMock.mockResolvedValue({
      _id: taskId,
      workspace: workspaceId,
      project: projectId,
      isArchived: false,
    });

    uploadStreamMock.mockImplementation((options, callback) => {
      const { PassThrough } = require("node:stream");
      const stream = new PassThrough();

      queueMicrotask(() => {
        callback(null, {
          public_id: "worksync/task-attachments/requirements",
          secure_url:
            "https://res.cloudinary.com/demo/raw/upload/requirements.pdf",
          format: "pdf",
        });
      });

      return stream;
    });

    cloudinaryDestroyMock.mockResolvedValue({
      result: "ok",
    });

    taskAttachmentCreateMock.mockResolvedValue(attachment);

    taskAttachmentFindByIdMock.mockReturnValue({
      populate: vi.fn().mockResolvedValue(attachment),
    });

    taskAttachmentFindMock.mockReturnValue(createQuery([attachment]));

    taskAttachmentFindOneMock.mockResolvedValue(attachment);

    taskAttachmentDeleteOneMock.mockResolvedValue({
      deletedCount: 1,
    });
  });

  describe("uploadTaskAttachment", () => {
    it("uploads a PDF attachment successfully", async () => {
      const result = await taskAttachmentService.uploadTaskAttachment(
        workspaceId,
        projectId,
        taskId,
        userId,
        file,
      );

      expect(result).toBe(attachment);
      expect(uploadStreamMock).toHaveBeenCalledOnce();

      expect(taskAttachmentCreateMock).toHaveBeenCalledWith(
        expect.objectContaining({
          workspace: workspaceId,
          project: projectId,
          task: taskId,
          uploadedBy: userId,
          originalName: "requirements.pdf",
          resourceType: "raw",
          mimeType: "application/pdf",
          size: 2048,
        }),
      );
    });

    it("uploads an image using the image resource type", async () => {
      const imageFile = {
        ...file,
        originalname: "screenshot.png",
        mimetype: "image/png",
      };

      await taskAttachmentService.uploadTaskAttachment(
        workspaceId,
        projectId,
        taskId,
        userId,
        imageFile,
      );

      expect(uploadStreamMock).toHaveBeenCalledWith(
        expect.objectContaining({
          resource_type: "image",
        }),
        expect.any(Function),
      );
    });

    it("rejects an upload when no file is provided", async () => {
      await expect(
        taskAttachmentService.uploadTaskAttachment(
          workspaceId,
          projectId,
          taskId,
          userId,
          null,
        ),
      ).rejects.toMatchObject({
        statusCode: 400,
        message: "Please select a file to upload.",
      });

      expect(uploadStreamMock).not.toHaveBeenCalled();
    });

    it("rejects users without project access", async () => {
      projectMemberFindOneMock.mockResolvedValue(null);

      await expect(
        taskAttachmentService.uploadTaskAttachment(
          workspaceId,
          projectId,
          taskId,
          userId,
          file,
        ),
      ).rejects.toMatchObject({
        statusCode: 403,
      });

      expect(uploadStreamMock).not.toHaveBeenCalled();
    });

    it("rejects uploads when the task is archived or missing", async () => {
      taskFindOneMock.mockResolvedValue(null);

      await expect(
        taskAttachmentService.uploadTaskAttachment(
          workspaceId,
          projectId,
          taskId,
          userId,
          file,
        ),
      ).rejects.toMatchObject({
        statusCode: 404,
      });

      expect(uploadStreamMock).not.toHaveBeenCalled();
    });

    it("returns an error when Cloudinary upload fails", async () => {
      uploadStreamMock.mockImplementation((options, callback) => {
        const { PassThrough } = require("node:stream");
        const stream = new PassThrough();

        queueMicrotask(() => {
          callback(new Error("Cloudinary unavailable"));
        });

        return stream;
      });

      await expect(
        taskAttachmentService.uploadTaskAttachment(
          workspaceId,
          projectId,
          taskId,
          userId,
          file,
        ),
      ).rejects.toMatchObject({
        statusCode: 500,
        message: "Failed to upload task attachment.",
      });

      expect(taskAttachmentCreateMock).not.toHaveBeenCalled();
    });
  });

  describe("getTaskAttachments", () => {
    it("returns task attachments sorted by creation date", async () => {
      const result = await taskAttachmentService.getTaskAttachments(
        workspaceId,
        projectId,
        taskId,
        userId,
      );

      expect(result).toEqual([attachment]);
      expect(taskAttachmentFindMock).toHaveBeenCalledWith({
        workspace: workspaceId,
        project: projectId,
        task: taskId,
      });
    });

    it("rejects users without workspace access", async () => {
      workspaceMemberFindOneMock.mockResolvedValue(null);

      await expect(
        taskAttachmentService.getTaskAttachments(
          workspaceId,
          projectId,
          taskId,
          userId,
        ),
      ).rejects.toMatchObject({
        statusCode: 403,
      });

      expect(taskAttachmentFindMock).not.toHaveBeenCalled();
    });
  });

  describe("deleteTaskAttachment", () => {
    it("deletes an attachment successfully", async () => {
      const result = await taskAttachmentService.deleteTaskAttachment(
        workspaceId,
        projectId,
        taskId,
        attachmentId,
        userId,
      );

      expect(result).toEqual({
        attachmentId,
        deleted: true,
      });

      expect(cloudinaryDestroyMock).toHaveBeenCalledWith(attachment.publicId, {
        resource_type: attachment.resourceType,
        invalidate: true,
      });

      expect(taskAttachmentDeleteOneMock).toHaveBeenCalledOnce();
    });

    it("rejects an invalid attachment ID", async () => {
      await expect(
        taskAttachmentService.deleteTaskAttachment(
          workspaceId,
          projectId,
          taskId,
          "invalid-id",
          userId,
        ),
      ).rejects.toMatchObject({
        statusCode: 400,
      });
    });

    it("rejects deletion by a user who is not the uploader or an admin", async () => {
      workspaceMemberFindOneMock.mockResolvedValue({
        workspace: workspaceId,
        user: otherUserId,
        role: "member",
        status: "active",
      });

      projectMemberFindOneMock.mockResolvedValue({
        project: projectId,
        user: userId,
        status: "active",
      });

      taskAttachmentFindOneMock.mockResolvedValue({
        ...attachment,
        uploadedBy: otherUserId,
      });

      await expect(
        taskAttachmentService.deleteTaskAttachment(
          workspaceId,
          projectId,
          taskId,
          attachmentId,
          userId,
        ),
      ).rejects.toMatchObject({
        statusCode: 403,
      });

      expect(cloudinaryDestroyMock).not.toHaveBeenCalled();
      expect(taskAttachmentDeleteOneMock).not.toHaveBeenCalled();
    });

    it("does not delete the database record when Cloudinary deletion fails", async () => {
      cloudinaryDestroyMock.mockRejectedValue(
        new Error("Cloudinary unavailable"),
      );

      await expect(
        taskAttachmentService.deleteTaskAttachment(
          workspaceId,
          projectId,
          taskId,
          attachmentId,
          userId,
        ),
      ).rejects.toMatchObject({
        statusCode: 502,
      });

      expect(taskAttachmentDeleteOneMock).not.toHaveBeenCalled();
    });
  });
});
