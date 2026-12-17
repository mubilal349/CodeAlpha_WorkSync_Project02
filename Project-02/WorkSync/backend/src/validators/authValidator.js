import { z } from "zod";

const registerSchema = z.object({
  body: z.object({
    name: z
      .string()
      .trim()
      .min(2, "Name must contain at least 2 characters.")
      .max(80, "Name cannot exceed 80 characters."),

    email: z
      .string()
      .trim()
      .email("Please provide a valid email address.")
      .max(254, "Email cannot exceed 254 characters.")
      .transform((value) => value.toLowerCase()),

    password: z
      .string()
      .min(8, "Password must contain at least 8 characters.")
      .max(128, "Password cannot exceed 128 characters."),
  }),
  params: z.object({}),
  query: z.object({}),
});

const loginSchema = z.object({
  body: z.object({
    email: z
      .string()
      .trim()
      .email("Please provide a valid email address.")
      .max(254, "Email cannot exceed 254 characters.")
      .transform((value) => value.toLowerCase()),

    password: z
      .string()
      .min(1, "Password is required.")
      .max(128, "Password cannot exceed 128 characters."),
  }),
  params: z.object({}),
  query: z.object({}),
});

const forgotPasswordSchema = z.object({
  body: z.object({
    email: z
      .string()
      .trim()
      .email("Please provide a valid email address.")
      .max(254, "Email cannot exceed 254 characters.")
      .transform((value) => value.toLowerCase()),
  }),
  params: z.object({}),
  query: z.object({}),
});

const resetPasswordSchema = z.object({
  body: z.object({
    token: z
      .string()
      .regex(/^[a-f0-9]{64}$/i, "Invalid or expired password reset token."),

    password: z
      .string()
      .min(8, "Password must contain at least 8 characters.")
      .max(128, "Password cannot exceed 128 characters."),
  }),
  params: z.object({}),
  query: z.object({}),
});

export {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
};
