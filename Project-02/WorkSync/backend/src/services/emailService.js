import nodemailer from "nodemailer";

import emailConfig from "../config/email.js";
import ApiError from "../utils/ApiError.js";

const sendWithEthereal = async ({ to, subject, html, text }) => {
  const info = await emailConfig.transporter.sendMail({
    from: emailConfig.from,
    to,
    subject,
    html,
    text,
  });

  const previewUrl = nodemailer.getTestMessageUrl(info);

  console.log("\nEthereal email sent successfully!");
  console.log("Message ID:", info.messageId);
  console.log("Preview URL:", previewUrl || "Unavailable");
  console.log("");

  return {
    messageId: info.messageId,
    previewUrl,
  };
};

const sendWithResend = async ({ to, subject, html, text }) => {
  const { data, error } = await emailConfig.resend.emails.send({
    from: emailConfig.from,
    to,
    subject,
    html,
    text,
  });

  if (error) {
    console.error("Resend email delivery failed:", {
      name: error.name,
      message: error.message,
      statusCode: error.statusCode,
      code: error.code,
    });

    throw new ApiError(
      502,
      "Unable to send email right now. Please try again later.",
    );
  }

  return data;
};

const sendEmail = async (emailData) => {
  if (!emailConfig.emailConfigured) {
    throw new ApiError(
      503,
      "Email service is not configured. Please try again later.",
    );
  }

  try {
    if (emailConfig.provider === "ethereal") {
      return await sendWithEthereal(emailData);
    }

    return await sendWithResend(emailData);
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    console.error("Email delivery failed:", {
      name: error.name,
      message: error.message,
      code: error.code,
    });

    throw new ApiError(
      502,
      "Unable to send email right now. Please try again later.",
    );
  }
};

const emailService = { sendEmail };

export default emailService;
