import "dotenv/config";
import { z } from "zod";

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "production", "test"])
      .default("development"),

    PORT: z.coerce.number().int().positive().default(5000),

    CLIENT_URL: z.string().url(),

    MONGODB_URI: z.string().min(1),

    JWT_SECRET: z.string().min(32),

    JWT_EXPIRES_IN: z.string().default("1d"),

    CLOUDINARY_CLOUD_NAME: z.string().optional(),
    CLOUDINARY_API_KEY: z.string().optional(),
    CLOUDINARY_API_SECRET: z.string().optional(),

    RESEND_API_KEY: z.string().min(1).optional(),
    EMAIL_FROM: z.string().min(1).optional(),
  })
  .superRefine((data, ctx) => {
    const cloudinaryValues = [
      data.CLOUDINARY_CLOUD_NAME,
      data.CLOUDINARY_API_KEY,
      data.CLOUDINARY_API_SECRET,
    ];

    const hasAnyCloudinaryValue = cloudinaryValues.some(Boolean);
    const hasAllCloudinaryValues = cloudinaryValues.every(Boolean);

    if (hasAnyCloudinaryValue && !hasAllCloudinaryValues) {
      ctx.addIssue({
        code: "custom",
        message:
          "All Cloudinary credentials must be provided when Cloudinary is configured.",
        path: ["CLOUDINARY_CLOUD_NAME"],
      });
    }

    const hasResendApiKey = Boolean(data.RESEND_API_KEY);
    const hasEmailFrom = Boolean(data.EMAIL_FROM);

    if (hasResendApiKey !== hasEmailFrom) {
      ctx.addIssue({
        code: "custom",
        message:
          "RESEND_API_KEY and EMAIL_FROM must both be provided when email is configured.",
        path: ["RESEND_API_KEY"],
      });
    }
  });

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error(
    "Invalid environment configuration:",
    parsedEnv.error.flatten().fieldErrors,
  );

  process.exit(1);
}

export const env = parsedEnv.data;
