import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format.");

const activityParamsSchema = z.object({
  workspaceId: objectIdSchema,
});

const projectActivityParamsSchema = activityParamsSchema.extend({
  projectId: objectIdSchema,
});

const taskActivityParamsSchema = projectActivityParamsSchema.extend({
  taskId: objectIdSchema,
});

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.enum(["oldest", "newest"]).default("newest"),
});

export const workspaceActivitySchema = z.object({
  body: z.object({}).optional(),
  params: activityParamsSchema,
  query: paginationSchema,
});

export const projectActivitySchema = z.object({
  body: z.object({}).optional(),
  params: projectActivityParamsSchema,
  query: paginationSchema,
});

export const taskActivitySchema = z.object({
  body: z.object({}).optional(),
  params: taskActivityParamsSchema,
  query: paginationSchema,
});
