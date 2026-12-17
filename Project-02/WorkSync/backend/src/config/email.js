import { Resend } from "resend";
import nodemailer from "nodemailer";

import { env } from "./env.js";

const isDevelopment = env.NODE_ENV === "development";

const smtpConfigured = Boolean(
  env.SMTP_HOST && env.SMTP_PORT && env.SMTP_USER && env.SMTP_PASS,
);

const resendConfigured = Boolean(env.RESEND_API_KEY && env.EMAIL_FROM);

const transporter =
  isDevelopment && smtpConfigured
    ? nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: false,
        auth: {
          user: env.SMTP_USER,
          pass: env.SMTP_PASS,
        },
      })
    : null;

const resend =
  !isDevelopment && resendConfigured ? new Resend(env.RESEND_API_KEY) : null;

const emailConfig = {
  provider: isDevelopment ? "ethereal" : "resend",
  transporter,
  resend,
  emailConfigured: isDevelopment ? Boolean(transporter) : Boolean(resend),
  from: isDevelopment ? env.SMTP_USER || null : env.EMAIL_FROM || null,
};

export default emailConfig;
