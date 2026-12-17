import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Mail, Workflow } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import ROUTES from "../../constants/routes";
import authService from "../../services/authService";

const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email address is required.")
    .email("Please enter a valid email address."),
});

function ForgotPasswordPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

  const onSubmit = async ({ email }) => {
    setIsLoading(true);
    setSuccessMessage("");
    setServerError("");

    try {
      await authService.forgotPassword(email);

      setSuccessMessage(
        "If an account exists with that email address, you will receive a password reset link shortly. Please check your inbox.",
      );
    } catch (error) {
      setServerError(
        error.response?.data?.message ||
          "Unable to process your request right now. Please try again.",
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
          <div className="mb-7">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Mail size={23} />
            </div>

            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Account recovery
            </p>

            <h2 className="mt-2 text-2xl font-bold tracking-tight">
              Forgot your password?
            </h2>

            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Enter the email address associated with your account. If it
              exists, we will send you a link to reset your password.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <Input
              label="Email address"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              required
              error={errors.email?.message}
              {...register("email")}
            />

            {successMessage && (
              <div
                role="status"
                className="rounded-lg border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm leading-6 text-green-700 dark:text-green-400"
              >
                {successMessage}
              </div>
            )}

            {serverError && (
              <div
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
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
              Send reset link
            </Button>
          </form>

          <div className="mt-7 border-t border-border pt-6">
            <Link
              to={ROUTES.LOGIN}
              className="flex items-center justify-center gap-2 text-sm font-semibold text-primary hover:underline"
            >
              <ArrowLeft size={16} />
              Back to sign in
            </Link>
          </div>
        </section>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} WorkSync. All rights reserved.
        </p>
      </div>
    </main>
  );
}

export default ForgotPasswordPage;
