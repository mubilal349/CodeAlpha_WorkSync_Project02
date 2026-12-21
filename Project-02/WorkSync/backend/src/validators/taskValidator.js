import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format.");

const prioritySchema = z.enum(["low", "medium", "high", "urgent"]);

const statusSchema = z.enum(["todo", "in_progress", "done"]);

const dateSchema = z.string().datetime({ offset: true }).or(z.null());

const taskIdParams = z.object({
  workspaceId: objectIdSchema,
  projectId: objectIdSchema,
  taskId: objectIdSchema,
});

const projectParams = z.object({
  workspaceId: objectIdSchema,
  projectId: objectIdSchema,
});

export const createTaskSchema = z.object({
  body: z
    .object({
      title: z
        .string()
        .trim()
        .min(2, "Task title must contain at least 2 characters.")
        .max(150, "Task title cannot exceed 150 characters."),

      description: z
        .string()
        .trim()
        .max(5000, "Description cannot exceed 5000 characters.")
        .optional(),

      columnId: objectIdSchema,

      priority: prioritySchema.optional(),

      status: statusSchema.optional(),

      assignees: z
        .array(objectIdSchema)
        .max(20, "A task cannot have more than 20 assignees.")
        .optional(),

      startDate: dateSchema.optional(),

      dueDate: dateSchema.optional(),

      order: z.number().int().min(0).optional(),
    })
    .superRefine((data, ctx) => {
      if (
        data.startDate &&
        data.dueDate &&
        new Date(data.dueDate) < new Date(data.startDate)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["dueDate"],
          message: "Due date cannot be earlier than start date.",
        });
      }
    }),

  params: projectParams,

  query: z.object({}).optional(),
});

export const updateTaskSchema = z.object({
  body: z
    .object({
      title: z.string().trim().min(2).max(150).optional(),

      description: z.string().trim().max(5000).optional(),

      priority: prioritySchema.optional(),

      status: statusSchema.optional(),

      startDate: dateSchema.optional(),

      dueDate: dateSchema.optional(),
    })
    .superRefine((data, ctx) => {
      if (
        data.startDate &&
        data.dueDate &&
        new Date(data.dueDate) < new Date(data.startDate)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["dueDate"],
          message: "Due date cannot be earlier than start date.",
        });
      }

      if (Object.keys(data).length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "At least one field is required.",
        });
      }
    }),

  params: taskIdParams,

  query: z.object({}).optional(),
});

export const moveTaskSchema = z.object({
  body: z.object({
    columnId: objectIdSchema,
    order: z.number().int().min(0).optional(),
  }),

  params: taskIdParams,

  query: z.object({}).optional(),
});

export const assignTaskSchema = z.object({
  body: z.object({
    assignees: z
      .array(objectIdSchema)
      .max(20, "A task cannot have more than 20 assignees."),
  }),

  params: taskIdParams,

  query: z.object({}).optional(),
});

export const reorderTasksSchema = z.object({
  body: z.object({
    columnId: objectIdSchema,

    tasks: z
      .array(
        z.object({
          taskId: objectIdSchema,
          order: z.number().int().min(0),
        }),
      )
      .min(1, "At least one task is required.")
      .max(500, "Cannot reorder more than 500 tasks at once."),
  }),

  params: projectParams,

  query: z.object({}).optional(),
});

export const taskIdSchema = z.object({
  body: z.object({}).optional(),

  params: taskIdParams,

  query: z.object({}).optional(),
});

export const taskListSchema = z.object({
  body: z.object({}).optional(),

  params: projectParams,

  query: z.object({
    columnId: objectIdSchema.optional(),
    assigneeId: objectIdSchema.optional(),
    priority: prioritySchema.optional(),
    status: statusSchema.optional(),
    search: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
});

export const taskAttachmentIdSchema = z.object({
  body: z.object({}).optional(),

  params: z.object({
    workspaceId: objectIdSchema,
    projectId: objectIdSchema,
    taskId: objectIdSchema,
    attachmentId: objectIdSchema,
  }),

  query: z.object({}).optional(),
});
