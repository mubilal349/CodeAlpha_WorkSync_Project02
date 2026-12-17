import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Workflow } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import ROUTES from "../../constants/routes";
import useAuth from "../../hooks/useAuth";

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must contain at least 2 characters.")
      .max(80, "Name cannot exceed 80 characters."),
    email: z
      .string()
      .trim()
      .email("Please enter a valid email address.")
      .max(254, "Email cannot exceed 254 characters."),
    password: z
      .string()
      .min(8, "Password must contain at least 8 characters.")
      .max(128, "Password cannot exceed 128 characters."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  const destination = location.state?.from || ROUTES.DASHBOARD;

  const {
    register: registerUser,
    isAuthenticated,
    isLoading,
    error,
    clearError,
  } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  if (isAuthenticated) {
    return <Navigate to={destination} replace />;
  }

  const onSubmit = async (values) => {
    clearError();

    const userData = {
      name: values.name,
      email: values.email,
      password: values.password,
    };

    try {
      await registerUser(userData);
      navigate(destination, { replace: true });
    } catch {
      // Display the registration error from the auth store.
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
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Get started
            </p>

            <h2 className="mt-2 text-2xl font-bold tracking-tight">
              Create your account
            </h2>

            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Join WorkSync and bring your team's work together.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <Input
              label="Full name"
              placeholder="Your full name"
              autoComplete="name"
              required
              error={errors.name?.message}
              {...register("name", { onChange: clearError })}
            />

            <Input
              label="Email address"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              required
              error={errors.email?.message}
              {...register("email", { onChange: clearError })}
            />

            <div className="relative">
              <Input
                label="Password"
                type={showPassword ? "text" : "password"}
                placeholder="At least 8 characters"
                autoComplete="new-password"
                required
                hint="Use at least 8 characters."
                error={errors.password?.message}
                className="pr-12"
                {...register("password", { onChange: clearError })}
              />

              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-9 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <div className="relative">
              <Input
                label="Confirm password"
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Re-enter your password"
                autoComplete="new-password"
                required
                error={errors.confirmPassword?.message}
                className="pr-12"
                {...register("confirmPassword")}
              />

              <button
                type="button"
                onClick={() => setShowConfirmPassword((current) => !current)}
                aria-label={
                  showConfirmPassword
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
                className="absolute right-3 top-9 text-muted-foreground hover:text-foreground"
              >
                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
              >
                {error}
              </div>
            )}

            <Button
              type="submit"
              fullWidth
              loading={isLoading}
              disabled={isLoading}
            >
              Create account
            </Button>
          </form>

          <div className="mt-7 border-t border-border pt-6 text-center">
            <p className="text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link
                to={ROUTES.LOGIN}
                state={{ from: location.state?.from }}
                className="font-semibold text-primary hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>
        </section>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} WorkSync. All rights reserved.
        </p>
      </div>
    </main>
  );
}

export default RegisterPage;
