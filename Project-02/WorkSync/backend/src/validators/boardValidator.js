import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format.");

const columnSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Column name is required.")
    .max(50, "Column name cannot exceed 50 characters."),

  color: z
    .string()
    .trim()
    .max(20, "Column color cannot exceed 20 characters.")
    .optional(),

  order: z.number().int().min(0, "Column order cannot be negative."),

  isDefault: z.boolean().optional(),
});

export const createBoardSchema = z.object({
  body: z.object({
    name: z
      .string()
      .trim()
      .min(2, "Board name must contain at least 2 characters.")
      .max(100, "Board name cannot exceed 100 characters.")
      .optional(),

    description: z
      .string()
      .trim()
      .max(500, "Description cannot exceed 500 characters.")
      .optional(),

    columns: z
      .array(columnSchema)
      .max(20, "A board cannot have more than 20 columns.")
      .optional(),
  }),

  params: z.object({
    projectId: objectIdSchema,
  }),

  query: z.object({}).optional(),
});

export const updateBoardSchema = z.object({
  body: z
    .object({
      name: z
        .string()
        .trim()
        .min(2, "Board name must contain at least 2 characters.")
        .max(100, "Board name cannot exceed 100 characters.")
        .optional(),

      description: z
        .string()
        .trim()
        .max(500, "Description cannot exceed 500 characters.")
        .optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field is required.",
    }),

  params: z.object({
    projectId: objectIdSchema,
  }),

  query: z.object({}).optional(),
});

export const addBoardColumnSchema = z.object({
  body: columnSchema,

  params: z.object({
    projectId: objectIdSchema,
  }),

  query: z.object({}).optional(),
});

export const updateBoardColumnSchema = z.object({
  body: z
    .object({
      name: z
        .string()
        .trim()
        .min(1, "Column name is required.")
        .max(50, "Column name cannot exceed 50 characters.")
        .optional(),

      color: z
        .string()
        .trim()
        .max(20, "Column color cannot exceed 20 characters.")
        .optional(),

      order: z
        .number()
        .int()
        .min(0, "Column order cannot be negative.")
        .optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field is required.",
    }),

  params: z.object({
    projectId: objectIdSchema,
    columnId: objectIdSchema,
  }),

  query: z.object({}).optional(),
});

export const deleteBoardColumnSchema = z.object({
  body: z.object({}).optional(),

  params: z.object({
    projectId: objectIdSchema,
    columnId: objectIdSchema,
  }),

  query: z.object({}).optional(),
});

export const reorderBoardColumnsSchema = z.object({
  body: z.object({
    columns: z
      .array(
        z.object({
          columnId: objectIdSchema,
          order: z.number().int().min(0),
        }),
      )
      .min(1, "At least one column is required.")
      .max(20, "A board cannot have more than 20 columns."),
  }),

  params: z.object({
    projectId: objectIdSchema,
  }),

  query: z.object({}).optional(),
});
