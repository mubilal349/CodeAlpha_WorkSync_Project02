import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  MailCheck,
  Workflow,
} from "lucide-react";

import Button from "../../components/common/Button";
import invitationService from "../../services/invitationService";
import useWorkspaceStore from "../../stores/workspaceStore";

function AcceptInvitationPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get("token");

  const [isAccepting, setIsAccepting] = useState(false);
  const [isAccepted, setIsAccepted] = useState(false);
  const [error, setError] = useState("");

  const fetchWorkspaceById = useWorkspaceStore(
    (state) => state.fetchWorkspaceById,
  );
  const fetchWorkspaces = useWorkspaceStore((state) => state.fetchWorkspaces);

  const handleAcceptInvitation = async () => {
    if (!token || isAccepting || isAccepted) {
      return;
    }

    setIsAccepting(true);
    setError("");

    try {
      const membership = await invitationService.acceptInvitation(token);

      const workspaceId = membership?.workspace?._id || membership?.workspace;

      if (workspaceId) {
        try {
          await fetchWorkspaceById(String(workspaceId));
        } catch {
          // Fall back to refreshing the complete workspace list.
          await fetchWorkspaces({ force: true });
        }
      } else {
        await fetchWorkspaces({ force: true });
      }

      setIsAccepted(true);
    } catch (acceptError) {
      setError(
        acceptError.response?.data?.message ||
          acceptError.message ||
          "We couldn't accept this invitation. Please try again.",
      );
    } finally {
      setIsAccepting(false);
    }
  };

  if (!token) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground">
        <section className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-sm sm:p-8">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-danger/10 text-danger">
            <AlertCircle size={28} />
          </div>

          <h1 className="mt-5 text-2xl font-bold tracking-tight">
            Invalid invitation link
          </h1>

          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            This invitation link is missing its token. Please open the
            invitation link from your email again.
          </p>

          <Button
            fullWidth
            className="mt-6"
            onClick={() => navigate("/workspaces", { replace: true })}
          >
            Go to workspaces
          </Button>
        </section>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground">
      <div className="w-full max-w-md">
        <div className="mb-8 flex items-center justify-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Workflow size={25} />
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight">WorkSync</h1>
            <p className="text-xs text-muted-foreground">
              Better teamwork, together.
            </p>
          </div>
        </div>

        <section className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            {isAccepted ? <CheckCircle2 size={28} /> : <MailCheck size={28} />}
          </div>

          {isAccepted ? (
            <>
              <div className="mt-5 text-center">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Invitation accepted
                </p>

                <h2 className="mt-2 text-2xl font-bold tracking-tight">
                  You're part of the team!
                </h2>

                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Your invitation has been accepted successfully. You can now
                  access your new workspace and collaborate with your team.
                </p>
              </div>

              <Button
                fullWidth
                className="mt-7"
                onClick={() => navigate("/workspaces", { replace: true })}
              >
                Go to workspace
                <ArrowRight size={16} />
              </Button>
            </>
          ) : (
            <>
              <div className="mt-5 text-center">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  You're invited
                </p>

                <h2 className="mt-2 text-2xl font-bold tracking-tight">
                  Join the workspace
                </h2>

                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  You've received an invitation to collaborate on WorkSync.
                  Accept the invitation to become a workspace member.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-6 flex gap-3 rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
                >
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />
                  <p>{error}</p>
                </div>
              )}

              <Button
                fullWidth
                loading={isAccepting}
                disabled={isAccepting}
                className="mt-7"
                onClick={handleAcceptInvitation}
              >
                Accept invitation
                {!isAccepting && <ArrowRight size={16} />}
              </Button>

              <p className="mt-5 text-center text-xs leading-5 text-muted-foreground">
                Make sure you're signed in with the email address that received
                this invitation. Invitation links expire after 7 days.
              </p>
            </>
          )}
        </section>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Work together. Achieve more.
        </p>
      </div>
    </main>
  );
}

export default AcceptInvitationPage;
