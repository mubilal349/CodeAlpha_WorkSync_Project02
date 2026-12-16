import { z } from "zod";

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "Invalid ID.");

const createInvitationSchema = z.object({
  body: z
    .object({
      email: z
        .string()
        .trim()
        .email("Please provide a valid email address.")
        .max(254, "Email cannot exceed 254 characters.")
        .transform((value) => value.toLowerCase()),

      role: z.enum(["admin", "member"]).default("member"),
    })
    .strict(),

  params: z.object({
    workspaceId: objectIdSchema,
  }),

  query: z.object({}),
});

const acceptInvitationSchema = z.object({
  body: z
    .object({
      token: z
        .string()
        .min(32, "Invalid invitation token.")
        .max(256, "Invalid invitation token."),
    })
    .strict(),

  params: z.object({}),
  query: z.object({}),
});

const workspaceInvitationListSchema = z.object({
  body: z.object({}),

  params: z.object({
    workspaceId: objectIdSchema,
  }),

  query: z.object({}),
});

const invitationIdSchema = z.object({
  body: z.object({}),

  params: z.object({
    workspaceId: objectIdSchema,
    invitationId: objectIdSchema,
  }),

  query: z.object({}),
});

export {
  createInvitationSchema,
  acceptInvitationSchema,
  workspaceInvitationListSchema,
  invitationIdSchema,
};
