import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, LockKeyhole, Workflow } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import ROUTES from "../../constants/routes";
import authService from "../../services/authService";

const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must contain at least 8 characters.")
      .max(128, "Password cannot exceed 128 characters."),
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get("token") || "";
  const isValidTokenFormat = /^[a-fA-F0-9]{64}$/.test(token);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async ({ password }) => {
    setIsLoading(true);
    setServerError("");

    try {
      await authService.resetPassword(token, password);
      setIsSuccess(true);
    } catch (error) {
      setServerError(
        error.response?.data?.message ||
          "Unable to reset your password. The link may have expired or already been used.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground">
      <div className="w-full max-w-md">
        <Link
          to={ROUTES.HOME}
          className="mb-8 flex items-center justify-center gap-3"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Workflow size={25} />
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight">WorkSync</h1>
            <p className="text-xs text-muted-foreground">
              Better teamwork, together.
            </p>
          </div>
        </Link>

        <section className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
          {!isValidTokenFormat ? (
            <div>
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                <LockKeyhole size={23} />
              </div>

              <h2 className="text-2xl font-bold tracking-tight">
                Invalid reset link
              </h2>

              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                This password reset link is missing or invalid. Please request a
                new password reset link.
              </p>

              <Link to={ROUTES.FORGOT_PASSWORD} className="mt-6 block">
                <Button fullWidth>Request a new reset link</Button>
              </Link>
            </div>
          ) : isSuccess ? (
            <div>
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-green-500/10 text-green-600 dark:text-green-400">
                <LockKeyhole size={23} />
              </div>

              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Password updated
              </p>

              <h2 className="mt-2 text-2xl font-bold tracking-tight">
                You're all set!
              </h2>

              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Your password has been reset successfully. You can now sign in
                using your new password.
              </p>

              <Button
                fullWidth
                className="mt-6"
                onClick={() => navigate(ROUTES.LOGIN, { replace: true })}
              >
                Continue to sign in
              </Button>
            </div>
          ) : (
            <>
              <div className="mb-7">
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <LockKeyhole size={23} />
                </div>

                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Account recovery
                </p>

                <h2 className="mt-2 text-2xl font-bold tracking-tight">
                  Create a new password
                </h2>

                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Choose a strong password that you haven't used before.
                </p>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                <div>
                  <label
                    htmlFor="password"
                    className="mb-1 block text-sm font-medium text-foreground"
                  >
                    New password
                  </label>

                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your new password"
                      autoComplete="new-password"
                      required
                      className="pr-12"
                      error={errors.password?.message}
                      {...register("password")}
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((current) => !current)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-3 top-3 text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="confirmPassword"
                    className="mb-1 block text-sm font-medium text-foreground"
                  >
                    Confirm new password
                  </label>

                  <div className="relative">
                    <Input
                      id="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Confirm your new password"
                      autoComplete="new-password"
                      required
                      className="pr-12"
                      error={errors.confirmPassword?.message}
                      {...register("confirmPassword")}
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword((current) => !current)
                      }
                      aria-label={
                        showConfirmPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-3 top-3 text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>
                </div>

                {serverError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm leading-6 text-destructive"
                  >
                    {serverError}
                  </div>
                )}

                <Button
                  type="submit"
                  fullWidth
                  loading={isLoading}
                  disabled={isLoading}
                >
                  Reset password
                </Button>
              </form>
            </>
          )}

          {!isSuccess && isValidTokenFormat && (
            <div className="mt-7 border-t border-border pt-6">
              <Link
                to={ROUTES.LOGIN}
                className="flex items-center justify-center gap-2 text-sm font-semibold text-primary hover:underline"
              >
                <ArrowLeft size={16} />
                Back to sign in
              </Link>
            </div>
          )}
        </section>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} WorkSync. All rights reserved.
        </p>
      </div>
    </main>
  );
}

export default ResetPasswordPage;
