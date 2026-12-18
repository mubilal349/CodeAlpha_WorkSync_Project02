import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  Check,
  Globe,
  LockKeyhole,
  Save,
  Settings,
  Shield,
  Trash2,
  AlertTriangle,
  X,
} from "lucide-react";

import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import EmptyState from "../../components/common/EmptyState";
import Input from "../../components/common/Input";
import Loader from "../../components/common/Loader";
import Textarea from "../../components/common/Textarea";

import workspaceService from "../../services/workspaceService";
import useWorkspaceStore from "../../stores/workspaceStore";

function getErrorMessage(error, fallback) {
  return error.response?.data?.message || error.message || fallback;
}

function WorkspaceSettingsPage() {
  const { workspaceId } = useParams();
  const navigate = useNavigate();

  const fetchWorkspaces = useWorkspaceStore((state) => state.fetchWorkspaces);
  const removeWorkspaceFromState = useWorkspaceStore(
    (state) => state.removeWorkspaceFromState,
  );

  const [workspace, setWorkspace] = useState(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState("private");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const [pageError, setPageError] = useState("");
  const [formError, setFormError] = useState("");
  const [feedback, setFeedback] = useState(null);

  const membershipRole = workspace?.membershipRole;
  const isOwner = membershipRole === "owner";
  const canManageWorkspace = isOwner || membershipRole === "admin";

  useEffect(() => {
    let isMounted = true;

    const loadWorkspace = async () => {
      setIsLoading(true);
      setPageError("");

      try {
        const result = await workspaceService.getWorkspaceById(workspaceId);
        const data = result?.workspace || result;

        if (!isMounted) return;

        setWorkspace(data);
        setName(data.name || "");
        setDescription(data.description || "");
        setVisibility(data.settings?.visibility || "private");
      } catch (error) {
        if (!isMounted) return;

        setPageError(
          getErrorMessage(error, "Unable to load workspace settings."),
        );
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadWorkspace();

    return () => {
      isMounted = false;
    };
  }, [workspaceId]);

  const hasChanges = useMemo(() => {
    if (!workspace) return false;

    return (
      name.trim() !== (workspace.name || "") ||
      description.trim() !== (workspace.description || "") ||
      visibility !== (workspace.settings?.visibility || "private")
    );
  }, [workspace, name, description, visibility]);

  const handleSave = async (event) => {
    event.preventDefault();

    const trimmedName = name.trim();
    const trimmedDescription = description.trim();

    if (trimmedName.length < 2) {
      setFormError("Workspace name must contain at least 2 characters.");
      return;
    }

    if (trimmedName.length > 100) {
      setFormError("Workspace name cannot exceed 100 characters.");
      return;
    }

    if (trimmedDescription.length > 500) {
      setFormError("Description cannot exceed 500 characters.");
      return;
    }

    setIsSaving(true);
    setFormError("");
    setFeedback(null);

    try {
      const result = await workspaceService.updateWorkspace(workspaceId, {
        name: trimmedName,
        description: trimmedDescription,
        settings: { visibility },
      });

      const updatedWorkspace = result?.workspace || result;

      setWorkspace((current) => ({
        ...current,
        ...updatedWorkspace,
        settings: {
          ...current.settings,
          ...updatedWorkspace.settings,
        },
      }));

      setName(updatedWorkspace.name || trimmedName);
      setDescription(updatedWorkspace.description ?? trimmedDescription);
      setVisibility(updatedWorkspace.settings?.visibility || visibility);

      setFeedback({
        type: "success",
        message: "Workspace settings saved successfully.",
      });

      // Refresh the workspace list without changing the selected workspace.
      fetchWorkspaces({ force: true }).catch(() => {});
    } catch (error) {
      setFeedback({
        type: "error",
        message: getErrorMessage(
          error,
          "Unable to save workspace settings. Please try again.",
        ),
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    if (!workspace) return;

    setName(workspace.name || "");
    setDescription(workspace.description || "");
    setVisibility(workspace.settings?.visibility || "private");
    setFormError("");
    setFeedback(null);
  };

  const handleDeleteWorkspace = async () => {
    if (!isOwner) return;

    setIsDeleting(true);
    setFeedback(null);

    try {
      await workspaceService.deleteWorkspace(workspaceId);

      removeWorkspaceFromState(workspaceId);
      navigate("/workspaces", {
        replace: true,
        state: {
          message: "Workspace deleted successfully.",
        },
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message: getErrorMessage(
          error,
          "Unable to delete this workspace. Please try again.",
        ),
      });

      setIsDeleteDialogOpen(false);
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return <Loader label="Loading workspace settings..." />;
  }

  if (pageError) {
    return (
      <div className="space-y-5">
        <Button
          variant="ghost"
          onClick={() => navigate(`/workspaces/${workspaceId}`)}
        >
          <ArrowLeft size={17} />
          Back to workspace
        </Button>

        <Card>
          <div className="py-6 text-center">
            <p role="alert" className="text-sm text-danger">
              {pageError}
            </p>

            <Button
              className="mt-4"
              variant="outline"
              onClick={() => window.location.reload()}
            >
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
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <button
        type="button"
        onClick={() => navigate(`/workspaces/${workspaceId}`)}
        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft size={17} />
        Back to workspace
      </button>

      <section className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Settings size={26} />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Workspace management
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Workspace settings
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Manage the details, visibility, and lifecycle of{" "}
            <span className="font-semibold text-foreground">
              {workspace.name}
            </span>
            .
          </p>
        </div>

        <span className="w-fit rounded-full bg-muted px-3 py-1.5 text-xs font-semibold capitalize text-muted-foreground">
          {membershipRole || "Member"}
        </span>
      </section>

      {feedback && (
        <div
          role="status"
          className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
            feedback.type === "success"
              ? "border-success/30 bg-success/10 text-success"
              : "border-danger/30 bg-danger/10 text-danger"
          }`}
        >
          {feedback.type === "success" ? (
            <Check size={18} className="mt-0.5 shrink-0" />
          ) : (
            <X size={18} className="mt-0.5 shrink-0" />
          )}

          <p className="flex-1">{feedback.message}</p>

          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="shrink-0 opacity-70 hover:opacity-100"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {!canManageWorkspace && (
        <div className="flex items-start gap-3 rounded-xl border border-info/30 bg-info/10 p-4 text-sm text-info">
          <Shield size={18} className="mt-0.5 shrink-0" />
          <p>
            You have read-only access to these settings. Contact a workspace
            owner or admin if you need to make changes.
          </p>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <Card
          title="General information"
          description="Update the name and description your team sees."
        >
          <div className="space-y-5">
            <Input
              label="Workspace name"
              name="workspaceName"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Product Development"
              maxLength={100}
              required
              disabled={!canManageWorkspace || isSaving}
              hint={`${name.length}/100 characters`}
            />

            <Textarea
              label="Description"
              name="workspaceDescription"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describe what this workspace is used for..."
              rows={4}
              maxLength={500}
              disabled={!canManageWorkspace || isSaving}
              hint={`${description.length}/500 characters`}
            />
          </div>
        </Card>

        <Card
          title="Workspace visibility"
          description="Choose who can discover this workspace. Membership permissions still control access to workspace resources."
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => canManageWorkspace && setVisibility("private")}
              disabled={!canManageWorkspace || isSaving}
              aria-pressed={visibility === "private"}
              className={`rounded-xl border p-4 text-left transition-all ${
                visibility === "private"
                  ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                  : "border-border bg-background hover:border-primary/40"
              } disabled:cursor-not-allowed disabled:opacity-70`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-muted text-foreground">
                  <LockKeyhole size={19} />
                </div>

                {visibility === "private" && (
                  <Check size={18} className="text-primary" />
                )}
              </div>

              <h3 className="mt-4 text-sm font-semibold text-foreground">
                Private workspace
              </h3>

              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Keep the workspace private and restrict access to invited
                members.
              </p>
            </button>

            <button
              type="button"
              onClick={() => canManageWorkspace && setVisibility("public")}
              disabled={!canManageWorkspace || isSaving}
              aria-pressed={visibility === "public"}
              className={`rounded-xl border p-4 text-left transition-all ${
                visibility === "public"
                  ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                  : "border-border bg-background hover:border-primary/40"
              } disabled:cursor-not-allowed disabled:opacity-70`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-muted text-foreground">
                  <Globe size={19} />
                </div>

                {visibility === "public" && (
                  <Check size={18} className="text-primary" />
                )}
              </div>

              <h3 className="mt-4 text-sm font-semibold text-foreground">
                Public workspace
              </h3>

              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Make the workspace discoverable. Existing membership and
                authorization rules still apply.
              </p>
            </button>
          </div>

          <p className="mt-4 rounded-xl bg-muted/60 p-3 text-xs leading-5 text-muted-foreground">
            Changing visibility does not automatically invite people or grant
            them membership.
          </p>
        </Card>

        {canManageWorkspace && (
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
              disabled={!hasChanges || isSaving}
            >
              Discard changes
            </Button>

            <Button type="submit" loading={isSaving} disabled={!hasChanges}>
              <Save size={16} />
              Save settings
            </Button>
          </div>
        )}

        {formError && (
          <p
            role="alert"
            className="rounded-xl bg-danger/10 p-3 text-sm text-danger"
          >
            {formError}
          </p>
        )}
      </form>

      {isOwner && (
        <Card
          title="Danger zone"
          description="Actions here can affect workspace availability and its members."
        >
          <div className="flex flex-col gap-4 rounded-xl border border-danger/30 bg-danger/5 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-danger/10 text-danger">
                <AlertTriangle size={19} />
              </div>

              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Delete this workspace
                </h3>

                <p className="mt-1 max-w-xl text-xs leading-5 text-muted-foreground">
                  The workspace will be deactivated and its active memberships
                  and pending invitations will be removed. This action cannot be
                  undone through the workspace interface.
                </p>
              </div>
            </div>

            <Button
              type="button"
              variant="danger"
              className="shrink-0"
              onClick={() => setIsDeleteDialogOpen(true)}
            >
              <Trash2 size={16} />
              Delete workspace
            </Button>
          </div>
        </Card>
      )}

      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => {
          if (!isDeleting) setIsDeleteDialogOpen(false);
        }}
        onConfirm={handleDeleteWorkspace}
        loading={isDeleting}
        title="Delete this workspace?"
        description={`Are you sure you want to delete "${workspace.name}"? Its active memberships and pending invitations will be removed. You will be redirected to your remaining workspaces.`}
        confirmLabel="Delete workspace"
      />
    </div>
  );
}

export default WorkspaceSettingsPage;
