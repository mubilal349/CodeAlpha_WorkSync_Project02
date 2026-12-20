import { z } from "zod";

const updateProfileSchema = z.object({
  body: z
    .object({
      name: z
        .string()
        .trim()
        .min(2, "Name must contain at least 2 characters.")
        .max(80, "Name cannot exceed 80 characters.")
        .optional(),

      bio: z
        .string()
        .trim()
        .max(300, "Bio cannot exceed 300 characters.")
        .optional(),
    })
    .refine((data) => data.name !== undefined || data.bio !== undefined, {
      message: "Provide at least one profile field to update.",
    }),

  params: z.object({}),
  query: z.object({}),
});

export { updateProfileSchema };
