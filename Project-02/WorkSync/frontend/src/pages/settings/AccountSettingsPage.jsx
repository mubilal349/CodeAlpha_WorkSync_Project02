import { useState } from "react";
import {
  ShieldCheck,
  LockKeyhole,
  Mail,
  UserRound,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  ArrowUpRight,
  RefreshCw,
} from "lucide-react";

import useAuth from "../../hooks/useAuth";
import authService from "../../services/authService";
import Button from "../../components/common/Button";

function SettingsSection({ icon: Icon, title, description, children }) {
  return (
    <section className="rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex items-start gap-3 border-b border-border p-5 sm:p-6">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon size={20} />
        </div>

        <div>
          <h2 className="text-base font-semibold text-foreground">{title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>
      </div>

      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

function StatusBadge({ verified }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
        verified ? "bg-success/10 text-success" : "bg-warning/10 text-warning"
      }`}
    >
      {verified ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
      {verified ? "Verified" : "Not verified"}
    </span>
  );
}

function AccountSettingsPage() {
  const { user } = useAuth();

  const [isSendingReset, setIsSendingReset] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const email = user?.email || "No email available";
  const name = user?.fullName || user?.name || "WorkSync User";
  const isEmailVerified = Boolean(user?.isEmailVerified);

  const handlePasswordReset = async () => {
    if (!user?.email) {
      setFeedback({
        type: "error",
        message: "Your account email could not be found.",
      });
      return;
    }

    try {
      setIsSendingReset(true);
      setFeedback(null);

      await authService.forgotPassword(email);

      setFeedback({
        type: "success",
        message:
          "If your account is eligible, a password reset link has been sent to your registered email address. Please check your inbox.",
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error.response?.data?.message ||
          "Unable to send the password reset email. Please try again.",
      });
    } finally {
      setIsSendingReset(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-7 pb-10">
      {/* Page heading */}
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
          <span>Settings</span>
          <span>/</span>
          <span className="font-medium text-foreground">Account Settings</span>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Account Settings
        </h1>

        <p className="mt-2 text-sm text-muted-foreground sm:text-base">
          Manage your account information and security preferences.
        </p>
      </div>

      {/* Feedback */}
      {feedback && (
        <div
          role="status"
          className={`flex items-start gap-3 rounded-xl border p-4 ${
            feedback.type === "success"
              ? "border-success/20 bg-success/10 text-success"
              : "border-danger/20 bg-danger/10 text-danger"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
          ) : (
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
          )}

          <p className="text-sm leading-relaxed">{feedback.message}</p>
        </div>
      )}

      {/* Account information */}
      <SettingsSection
        icon={UserRound}
        title="Account Information"
        description="Review the basic information associated with your account."
      >
        <div className="space-y-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Full name
              </p>
              <p className="mt-1 text-sm font-semibold text-foreground">
                {name}
              </p>
            </div>
          </div>

          <div className="h-px bg-border" />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <Mail size={18} />
              </div>

              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Registered email
                </p>
                <p className="mt-1 truncate text-sm font-medium text-foreground">
                  {email}
                </p>
              </div>
            </div>

            <StatusBadge verified={isEmailVerified} />
          </div>

          {!isEmailVerified && (
            <p className="rounded-xl bg-warning/10 p-3 text-xs leading-relaxed text-warning">
              Your email address is not verified. Email verification
              functionality can be connected here when its backend flow is
              available.
            </p>
          )}
        </div>
      </SettingsSection>

      {/* Password and security */}
      <SettingsSection
        icon={LockKeyhole}
        title="Password & Security"
        description="Keep your WorkSync account protected."
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ShieldCheck size={19} />
            </div>

            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Reset your password
              </h3>
              <p className="mt-1 max-w-lg text-sm leading-relaxed text-muted-foreground">
                Receive a secure password reset link at your registered email
                address.
              </p>
            </div>
          </div>

          <Button
            type="button"
            onClick={handlePasswordReset}
            disabled={isSendingReset || !user?.email}
            loading={isSendingReset}
            className="shrink-0"
          >
            {isSendingReset ? (
              "Sending..."
            ) : (
              <>
                <RefreshCw size={16} />
                Reset password
              </>
            )}
          </Button>
        </div>
      </SettingsSection>

      {/* Account status */}
      <SettingsSection
        icon={ShieldCheck}
        title="Account Status"
        description="Your current WorkSync account status."
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-foreground">
              Account availability
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Your account's current access status.
            </p>
          </div>

          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              user?.status === "suspended" || user?.status === "inactive"
                ? "bg-danger/10 text-danger"
                : "bg-success/10 text-success"
            }`}
          >
            {user?.status || "Active"}
          </span>
        </div>
      </SettingsSection>

      {/* Security information */}
      <div className="flex items-start gap-3 rounded-2xl border border-border bg-muted/40 p-4">
        <ShieldCheck size={20} className="mt-0.5 shrink-0 text-primary" />
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            Your security matters
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Never share your password or password reset link with anyone.
            WorkSync will never ask you to disclose your password.
          </p>
        </div>
      </div>
    </div>
  );
}

export default AccountSettingsPage;
