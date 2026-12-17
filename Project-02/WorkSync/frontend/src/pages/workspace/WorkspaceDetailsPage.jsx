import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Building2, Mail, Users, RefreshCw } from "lucide-react";

import workspaceService from "../../services/workspaceService";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import EmptyState from "../../components/common/EmptyState";
import Loader from "../../components/common/Loader";

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function WorkspaceDetailsPage() {
  const { workspaceId } = useParams();
  const navigate = useNavigate();

  const [workspace, setWorkspace] = useState(null);
  const [members, setMembers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const fetchDetails = async () => {
      setIsLoading(true);
      setError("");

      try {
        const [workspaceResult, membersResult] = await Promise.all([
          workspaceService.getWorkspaceById(workspaceId),
          workspaceService.getWorkspaceMembers(workspaceId),
        ]);

        if (!isMounted) return;

        setWorkspace(workspaceResult?.workspace || workspaceResult);

        const memberList = Array.isArray(membersResult)
          ? membersResult
          : membersResult?.members || [];

        setMembers(memberList);
      } catch (requestError) {
        if (!isMounted) return;

        setError(
          requestError.response?.data?.message ||
            "Unable to load workspace details. Please try again.",
        );
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchDetails();

    return () => {
      isMounted = false;
    };
  }, [workspaceId, refreshKey]);

  if (isLoading) {
    return <Loader label="Loading workspace details..." />;
  }

  if (error) {
    return (
      <div className="space-y-5">
        <Button variant="ghost" onClick={() => navigate("/workspaces")}>
          <ArrowLeft size={17} />
          Back to workspaces
        </Button>

        <Card>
          <div className="py-6 text-center">
            <p className="text-sm text-danger">{error}</p>

            <Button
              className="mt-4"
              onClick={() => setRefreshKey((current) => current + 1)}
            >
              <RefreshCw size={16} />
              Try again
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (!workspace) {
    return (
      <EmptyState
        icon={Building2}
        title="Workspace not found"
        description="This workspace may no longer be available."
        actionLabel="Back to workspaces"
        onAction={() => navigate("/workspaces")}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Back navigation */}
      <button
        type="button"
        onClick={() => navigate("/workspaces")}
        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft size={17} />
        Back to workspaces
      </button>

      {/* Workspace header */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Building2 size={27} />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Workspace
            </p>

            <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
              {workspace.name || "Untitled workspace"}
            </h1>

            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {workspace.description || "No workspace description provided."}
            </p>
          </div>
        </div>
      </section>

      {/* Members section */}
      <Card
        title="Workspace members"
        description="People who currently have access to this workspace."
        action={
          <div className="flex items-center gap-2 rounded-xl bg-muted px-3 py-2 text-sm font-semibold text-foreground">
            <Users size={16} />
            {members.length}
          </div>
        }
      >
        {members.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No members found"
            description="There are currently no active members in this workspace."
          />
        ) : (
          <div className="divide-y divide-border">
            {members.map((member) => {
              const user = member.user || {};
              const name = user.name || user.fullName || "Unknown user";
              const email = user.email || "No email available";
              const avatar = user.avatar || user.avatarUrl;

              return (
                <div
                  key={member._id}
                  className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {avatar ? (
                      <img
                        src={avatar}
                        alt={name}
                        className="size-11 shrink-0 rounded-full border border-border object-cover"
                      />
                    ) : (
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                        {getInitials(name) || "U"}
                      </div>
                    )}

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {name}
                      </p>

                      <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                        <Mail size={13} />
                        {email}
                      </p>
                    </div>
                  </div>

                  <span className="w-fit rounded-full bg-muted px-3 py-1.5 text-xs font-semibold capitalize text-muted-foreground">
                    {member.role || "Member"}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

export default WorkspaceDetailsPage;
