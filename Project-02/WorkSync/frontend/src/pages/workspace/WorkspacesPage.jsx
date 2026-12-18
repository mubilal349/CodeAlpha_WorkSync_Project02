import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  Check,
  FolderKanban,
  Plus,
  RefreshCw,
  Users,
  X,
} from "lucide-react";

import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import EmptyState from "../../components/common/EmptyState";
import Input from "../../components/common/Input";
import Loader from "../../components/common/Loader";
import Modal from "../../components/common/Modal";
import Textarea from "../../components/common/Textarea";
import workspaceService from "../../services/workspaceService";
import useWorkspaceStore from "../../stores/workspaceStore";

function WorkspacesPage() {
  const navigate = useNavigate();
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const activeWorkspace = useWorkspaceStore((state) => state.activeWorkspace);
  const isLoading = useWorkspaceStore((state) => state.isLoading);
  const isCreating = useWorkspaceStore((state) => state.isCreating);
  const error = useWorkspaceStore((state) => state.error);
  const hasLoaded = useWorkspaceStore((state) => state.hasLoaded);

  const fetchWorkspaces = useWorkspaceStore((state) => state.fetchWorkspaces);
  const createWorkspace = useWorkspaceStore((state) => state.createWorkspace);
  const setActiveWorkspace = useWorkspaceStore(
    (state) => state.setActiveWorkspace,
  );
  const clearError = useWorkspaceStore((state) => state.clearError);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState("");
  const [uniqueMemberCount, setUniqueMemberCount] = useState(null);

  useEffect(() => {
    if (!hasLoaded && !isLoading) {
      fetchWorkspaces().catch(() => {});
    }
  }, [hasLoaded, isLoading, fetchWorkspaces]);

  useEffect(() => {
    let isMounted = true;

    const fetchUniqueMemberCount = async () => {
      try {
        const summary = await workspaceService.getUniqueWorkspaceMemberCount();

        if (isMounted) {
          setUniqueMemberCount(summary.uniqueMemberCount);
        }
      } catch {
        if (isMounted) {
          setUniqueMemberCount(null);
        }
      }
    };

    fetchUniqueMemberCount();

    return () => {
      isMounted = false;
    };
  }, [workspaces]);

  const openCreateModal = () => {
    clearError();
    setFormError("");
    setName("");
    setDescription("");
    setIsModalOpen(true);
  };

  const closeCreateModal = () => {
    if (isCreating) return;

    setIsModalOpen(false);
    setFormError("");
    clearError();
  };

  const handleCreateWorkspace = async (event) => {
    event.preventDefault();
    setFormError("");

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

    try {
      await createWorkspace({
        name: trimmedName,
        description: trimmedDescription,
      });

      setIsModalOpen(false);
      setName("");
      setDescription("");
      setFormError("");
    } catch {
      // The workspace store exposes the API error.
    }
  };

  const handleRetry = () => {
    clearError();
    fetchWorkspaces({ force: true }).catch(() => {});
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 sm:space-y-8">
      {/* Page heading */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Workspace management
          </p>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Your workspaces
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            Organize your team's projects, collaborate with members, and keep
            your work connected in one place.
          </p>
        </div>

        <Button onClick={openCreateModal} className="w-full shrink-0 sm:w-auto">
          <Plus size={17} />
          Create workspace
        </Button>
      </section>

      {/* Workspace statistics */}
      <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Card
          padding="md"
          className="h-full min-h-[88px]"
          contentClassName="flex h-full min-h-[88px] items-center gap-4"
        >
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <FolderKanban size={21} />
          </div>

          <div className="min-w-0">
            <p className="text-2xl font-bold text-foreground tabular-nums">
              {workspaces.length}
            </p>
            <p className="text-sm text-muted-foreground">Total workspaces</p>
          </div>
        </Card>

        <Card
          padding="md"
          className="h-full min-h-[88px]"
          contentClassName="flex h-full min-h-[88px] items-center gap-4"
        >
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-success/10 text-success">
            <Check size={21} />
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-semibold text-foreground">
              {activeWorkspace?.name || "None selected"}
            </p>
            <p className="text-sm text-muted-foreground">Active workspace</p>
          </div>
        </Card>

        <Card
          padding="md"
          className="h-full min-h-[88px] sm:col-span-2 xl:col-span-1"
          contentClassName="flex h-full min-h-[88px] items-center gap-4"
        >
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-info/10 text-info">
            <Users size={21} />
          </div>

          <div className="min-w-0">
            <p className="text-2xl font-bold text-foreground tabular-nums">
              {uniqueMemberCount ?? "—"}
            </p>
            <p className="text-sm text-muted-foreground">
              Unique workspace members
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Unique owners and accepted members
            </p>
          </div>
        </Card>
      </div>

      {/* Workspace list */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              All workspaces
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Select a workspace to make it your active workspace.
            </p>
          </div>

          <span className="w-fit rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
            {workspaces.length}{" "}
            {workspaces.length === 1 ? "workspace" : "workspaces"}
          </span>
        </div>

        {isLoading && !hasLoaded ? (
          <Loader label="Loading your workspaces..." />
        ) : error && workspaces.length === 0 ? (
          <Card padding="lg">
            <div className="flex flex-col items-center text-center">
              <div className="flex size-12 items-center justify-center rounded-xl bg-danger/10 text-danger">
                <AlertCircle size={23} />
              </div>

              <h3 className="mt-4 font-semibold text-foreground">
                Unable to load workspaces
              </h3>

              <p className="mt-2 max-w-md text-sm text-muted-foreground">
                {error}
              </p>

              <Button
                variant="secondary"
                className="mt-5"
                onClick={handleRetry}
              >
                <RefreshCw size={16} />
                Try again
              </Button>
            </div>
          </Card>
        ) : workspaces.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No workspaces yet"
            description="Create your first workspace to start organizing projects and collaborating with your team."
            actionLabel="Create your first workspace"
            onAction={openCreateModal}
          />
        ) : (
          <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {workspaces.map((workspace) => {
              const isActive = workspace._id === activeWorkspace?._id;

              return (
                <article
                  key={workspace._id}
                  className={`group flex h-full min-w-0 flex-col rounded-2xl border p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                    isActive
                      ? "border-primary bg-primary/5 shadow-sm"
                      : "border-border bg-card hover:border-primary/40"
                  }`}
                >
                  <div className="flex w-full items-start justify-between gap-3">
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-lg font-bold text-primary">
                      {workspace.name?.charAt(0).toUpperCase() || "W"}
                    </div>

                    {isActive ? (
                      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                        <Check size={13} />
                        Active
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                        Workspace
                      </span>
                    )}
                  </div>

                  <div className="mt-4 w-full flex-1">
                    <h3 className="truncate text-base font-semibold text-foreground">
                      {workspace.name}
                    </h3>

                    <p className="mt-2 min-h-10 break-words text-sm leading-5 text-muted-foreground">
                      {workspace.description || "No description provided."}
                    </p>
                  </div>

                  <div className="mt-4 flex w-full items-center justify-between gap-3 border-t border-border pt-4">
                    <span className="truncate text-xs capitalize text-muted-foreground">
                      {workspace.membershipRole || "Member"}
                    </span>

                    <span className="shrink-0 text-xs font-medium text-muted-foreground">
                      {isActive ? "Currently selected" : "Not selected"}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={isActive ? "secondary" : "outline"}
                      onClick={() => setActiveWorkspace(workspace)}
                      disabled={isActive}
                    >
                      {isActive ? "Active" : "Make active"}
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      onClick={() => navigate(`/workspaces/${workspace._id}`)}
                    >
                      View details
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Create workspace modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={closeCreateModal}
        title="Create a workspace"
        description="Give your workspace a name and an optional description."
        size="md"
        closeOnOverlay={!isCreating}
      >
        <form onSubmit={handleCreateWorkspace} className="space-y-5">
          <Input
            label="Workspace name"
            name="workspaceName"
            placeholder="e.g. Product Development"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={100}
            required
            autoFocus
            hint="Choose a name your team will recognize."
          />

          <Textarea
            label="Description"
            name="workspaceDescription"
            placeholder="What will your team use this workspace for?"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={4}
            maxLength={500}
            hint={`${description.length}/500 characters`}
          />

          {formError && (
            <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
              {formError}
            </p>
          )}

          {error && (
            <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-border pt-4 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={closeCreateModal}
              disabled={isCreating}
            >
              <X size={16} />
              Cancel
            </Button>

            <Button type="submit" loading={isCreating}>
              <Plus size={16} />
              Create workspace
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default WorkspacesPage;
