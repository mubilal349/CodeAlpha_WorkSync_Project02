import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format.");

const projectParams = z.object({
  workspaceId: objectIdSchema,
  projectId: objectIdSchema,
  taskId: objectIdSchema,
});

const commentParams = projectParams.extend({
  commentId: objectIdSchema,
});

// Create a comment.
export const createCommentSchema = z.object({
  body: z.object({
    content: z
      .string()
      .trim()
      .min(1, "Comment cannot be empty.")
      .max(3000, "Comment cannot exceed 3000 characters."),
  }),
  params: projectParams,
  query: z.object({}).optional(),
});

// Update an existing comment.
export const updateCommentSchema = z.object({
  body: z.object({
    content: z
      .string()
      .trim()
      .min(1, "Comment cannot be empty.")
      .max(3000, "Comment cannot exceed 3000 characters."),
  }),
  params: commentParams,
  query: z.object({}).optional(),
});

// Validate comment deletion.
export const deleteCommentSchema = z.object({
  body: z.object({}).optional(),
  params: commentParams,
  query: z.object({}).optional(),
});

// List comments with pagination.
export const commentListSchema = z.object({
  body: z.object({}).optional(),
  params: projectParams,
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    sort: z.enum(["oldest", "newest"]).default("oldest"),
  }),
});
