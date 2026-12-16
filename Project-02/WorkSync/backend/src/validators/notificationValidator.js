import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid notification ID.");

const notificationListSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    unreadOnly: z
      .enum(["true", "false"])
      .optional()
      .transform((value) => value === "true"),
  }),
});

const notificationIdSchema = z.object({
  params: z.object({
    notificationId: objectIdSchema,
  }),
});

export { notificationListSchema, notificationIdSchema };
