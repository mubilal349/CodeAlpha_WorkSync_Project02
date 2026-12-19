import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format.");

const prioritySchema = z.enum(["low", "medium", "high", "urgent"]);

const statusSchema = z.enum(["todo", "in_progress", "done", "overdue"]);

export const myTasksQuerySchema = z.object({
  body: z.object({}).optional(),

  params: z.object({}),

  query: z.object({
    status: statusSchema.optional(),
    priority: prioritySchema.optional(),
    projectId: objectIdSchema.optional(),
    search: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
});
