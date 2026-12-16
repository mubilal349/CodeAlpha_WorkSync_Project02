import { z } from "zod";

const workspaceNameSchema = z
  .string()
  .trim()
  .min(2, "Workspace name must contain at least 2 characters.")
  .max(100, "Workspace name cannot exceed 100 characters.");

const workspaceDescriptionSchema = z
  .string()
  .trim()
  .max(500, "Description cannot exceed 500 characters.")
  .optional();

const createWorkspaceSchema = z.object({
  body: z
    .object({
      name: workspaceNameSchema,
      description: workspaceDescriptionSchema,
    })
    .strict(),
  params: z.object({}),
  query: z.object({}),
});

const updateWorkspaceSchema = z.object({
  body: z
    .object({
      name: workspaceNameSchema.optional(),
      description: workspaceDescriptionSchema,
      settings: z
        .object({
          visibility: z.enum(["private", "public"]),
        })
        .strict()
        .optional(),
    })
    .strict()
    .refine(
      (data) => Object.keys(data).length > 0,
      "At least one field is required for updating a workspace.",
    ),
  params: z.object({
    workspaceId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid workspace ID."),
  }),
  query: z.object({}),
});

const workspaceIdSchema = z.object({
  body: z.object({}),
  params: z.object({
    workspaceId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid workspace ID."),
  }),
  query: z.object({}),
});

const updateWorkspaceMemberRoleSchema = z.object({
  body: z
    .object({
      role: z.enum(["admin", "member"]),
    })
    .strict(),
  params: z.object({
    workspaceId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid workspace ID."),
    memberId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid member ID."),
  }),
  query: z.object({}),
});

const workspaceMemberIdSchema = z.object({
  body: z.object({}),
  params: z.object({
    workspaceId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid workspace ID."),
    memberId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid member ID."),
  }),
  query: z.object({}),
});

export {
  createWorkspaceSchema,
  updateWorkspaceSchema,
  workspaceIdSchema,
  updateWorkspaceMemberRoleSchema,
  workspaceMemberIdSchema,
};
