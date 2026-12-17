import { describe, it, expect, vi } from "vitest";

vi.mock("../src/services/emailService.js", () => ({
  default: {
    sendEmail: vi.fn().mockResolvedValue({
      id: "test-email-id",
    }),
  },
}));

import authService from "../src/services/authService.js";
import emailService from "../src/services/emailService.js";
import User from "../src/models/User.js";
import hashToken from "../src/utils/hashToken.js";

describe("WorkSync Password Reset", () => {
  const testUser = {
    name: "Reset Test User",
    email: "resetuser@example.com",
    password: "OldPassword123",
  };

  describe("forgotPassword", () => {
    it("should return a generic response for an unknown email", async () => {
      const result = await authService.forgotPassword({
        email: "unknown@example.com",
      });

      expect(result.message).toContain("If an account exists");
      expect(emailService.sendEmail).not.toHaveBeenCalled();
    });

    it("should generate a hashed token and send a reset email", async () => {
      const user = await User.create(testUser);

      const beforeRequest = Date.now();

      const result = await authService.forgotPassword({
        email: testUser.email,
      });

      expect(result.message).toContain("If an account exists");
      expect(emailService.sendEmail).toHaveBeenCalledTimes(1);

      const emailArguments = emailService.sendEmail.mock.calls[0][0];

      expect(emailArguments.to).toBe(testUser.email);
      expect(emailArguments.subject).toBe("Reset your WorkSync password");
      expect(emailArguments.html).toContain("Reset Password");

      const tokenMatch = emailArguments.text.match(/token=([a-f0-9]{64})/);

      expect(tokenMatch).not.toBeNull();

      const rawToken = tokenMatch[1];

      const updatedUser = await User.findById(user._id).select(
        "+passwordResetToken +passwordResetExpires",
      );

      expect(updatedUser.passwordResetToken).toBe(hashToken(rawToken));
      expect(updatedUser.passwordResetToken).not.toBe(rawToken);

      expect(updatedUser.passwordResetExpires.getTime()).toBeGreaterThan(
        beforeRequest,
      );

      expect(updatedUser.passwordResetExpires.getTime()).toBeLessThanOrEqual(
        Date.now() + 15 * 60 * 1000,
      );

      expect(updatedUser.toJSON().passwordResetToken).toBeUndefined();
      expect(updatedUser.toJSON().passwordResetExpires).toBeUndefined();
    });
  });

  describe("resetPassword", () => {
    it("should successfully reset the password with a valid token", async () => {
      const rawToken = "a".repeat(64);

      const user = await User.create({
        ...testUser,
        passwordResetToken: hashToken(rawToken),
        passwordResetExpires: new Date(Date.now() + 15 * 60 * 1000),
      });

      const result = await authService.resetPassword({
        token: rawToken,
        password: "NewPassword123",
      });

      expect(result.message).toContain("reset successfully");

      const updatedUser = await User.findById(user._id).select(
        "+password +passwordResetToken +passwordResetExpires",
      );

      expect(await updatedUser.comparePassword("NewPassword123")).toBe(true);

      expect(await updatedUser.comparePassword(testUser.password)).toBe(false);

      expect(updatedUser.passwordResetToken).toBeUndefined();
      expect(updatedUser.passwordResetExpires).toBeUndefined();
    });

    it("should reject an invalid reset token", async () => {
      await expect(
        authService.resetPassword({
          token: "b".repeat(64),
          password: "NewPassword123",
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        message: "Invalid or expired password reset token.",
      });
    });

    it("should reject an expired reset token", async () => {
      const rawToken = "c".repeat(64);

      await User.create({
        ...testUser,
        passwordResetToken: hashToken(rawToken),
        passwordResetExpires: new Date(Date.now() - 60 * 1000),
      });

      await expect(
        authService.resetPassword({
          token: rawToken,
          password: "NewPassword123",
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        message: "Invalid or expired password reset token.",
      });
    });

    it("should reject reuse of an already-used reset token", async () => {
      const rawToken = "d".repeat(64);

      const user = await User.create({
        ...testUser,
        passwordResetToken: hashToken(rawToken),
        passwordResetExpires: new Date(Date.now() + 15 * 60 * 1000),
      });

      await authService.resetPassword({
        token: rawToken,
        password: "NewPassword123",
      });

      await expect(
        authService.resetPassword({
          token: rawToken,
          password: "AnotherPassword123",
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        message: "Invalid or expired password reset token.",
      });

      const updatedUser = await User.findById(user._id).select("+password");

      expect(await updatedUser.comparePassword("NewPassword123")).toBe(true);
    });
  });
});
