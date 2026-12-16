import { z } from "zod";

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "Invalid ID.");

const createProjectSchema = z.object({
  body: z
    .object({
      name: z
        .string()
        .trim()
        .min(2, "Project name must contain at least 2 characters.")
        .max(100, "Project name cannot exceed 100 characters."),

      description: z
        .string()
        .trim()
        .max(1000, "Description cannot exceed 1000 characters.")
        .optional()
        .default(""),

      visibility: z
        .enum(["private", "workspace"])
        .optional()
        .default("private"),

      startDate: z.coerce.date().nullable().optional(),

      dueDate: z.coerce.date().nullable().optional(),
    })
    .strict()
    .superRefine((data, ctx) => {
      if (data.startDate && data.dueDate && data.dueDate < data.startDate) {
        ctx.addIssue({
          code: "custom",
          path: ["dueDate"],
          message: "Due date cannot be earlier than start date.",
        });
      }
    }),

  params: z.object({
    workspaceId: objectIdSchema,
  }),

  query: z.object({}),
});

const updateProjectSchema = z.object({
  body: z
    .object({
      name: z
        .string()
        .trim()
        .min(2, "Project name must contain at least 2 characters.")
        .max(100, "Project name cannot exceed 100 characters.")
        .optional(),

      description: z
        .string()
        .trim()
        .max(1000, "Description cannot exceed 1000 characters.")
        .optional(),

      visibility: z.enum(["private", "workspace"]).optional(),

      status: z.enum(["active", "archived", "completed"]).optional(),

      startDate: z.coerce.date().nullable().optional(),

      dueDate: z.coerce.date().nullable().optional(),
    })
    .strict()
    .refine(
      (data) => Object.keys(data).length > 0,
      "At least one field must be provided.",
    )
    .superRefine((data, ctx) => {
      if (data.startDate && data.dueDate && data.dueDate < data.startDate) {
        ctx.addIssue({
          code: "custom",
          path: ["dueDate"],
          message: "Due date cannot be earlier than start date.",
        });
      }
    }),

  params: z.object({
    workspaceId: objectIdSchema,
    projectId: objectIdSchema,
  }),

  query: z.object({}),
});

const projectIdSchema = z.object({
  body: z.object({}),
  params: z.object({
    workspaceId: objectIdSchema,
    projectId: objectIdSchema,
  }),
  query: z.object({}),
});

const addProjectMemberSchema = z.object({
  body: z
    .object({
      userId: objectIdSchema,
      role: z.enum(["manager", "contributor", "viewer"]).default("contributor"),
    })
    .strict(),

  params: z.object({
    workspaceId: objectIdSchema,
    projectId: objectIdSchema,
  }),

  query: z.object({}),
});

const updateProjectMemberRoleSchema = z.object({
  body: z
    .object({
      role: z.enum(["manager", "contributor", "viewer"]),
    })
    .strict(),

  params: z.object({
    workspaceId: objectIdSchema,
    projectId: objectIdSchema,
    memberId: objectIdSchema,
  }),

  query: z.object({}),
});

const projectMemberIdSchema = z.object({
  body: z.object({}),

  params: z.object({
    workspaceId: objectIdSchema,
    projectId: objectIdSchema,
    memberId: objectIdSchema,
  }),

  query: z.object({}),
});

export {
  createProjectSchema,
  updateProjectSchema,
  projectIdSchema,
  addProjectMemberSchema,
  updateProjectMemberRoleSchema,
  projectMemberIdSchema,
};
