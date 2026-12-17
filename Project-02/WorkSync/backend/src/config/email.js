import { Resend } from "resend";

import { env } from "./env.js";

const emailConfigured = Boolean(env.RESEND_API_KEY && env.EMAIL_FROM);

const resend = emailConfigured ? new Resend(env.RESEND_API_KEY) : null;

const emailConfig = {
  resend,
  emailConfigured,
  from: env.EMAIL_FROM || null,
};

export default emailConfig;
