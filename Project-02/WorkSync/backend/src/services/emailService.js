import emailConfig from "../config/email.js";
import ApiError from "../utils/ApiError.js";

const sendEmail = async ({ to, subject, html, text }) => {
  if (!emailConfig.emailConfigured || !emailConfig.resend) {
    throw new ApiError(
      503,
      "Email service is not configured. Please try again later.",
    );
  }

  const { data, error } = await emailConfig.resend.emails.send({
    from: emailConfig.from,
    to,
    subject,
    html,
    text,
  });

  if (error) {
    throw new ApiError(
      502,
      "Unable to send email right now. Please try again later.",
    );
  }

  return data;
};

const emailService = { sendEmail };

export default emailService;
