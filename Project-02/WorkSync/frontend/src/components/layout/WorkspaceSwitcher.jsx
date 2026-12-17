import { useState } from "react";
import { Check, ChevronsUpDown, Plus, RefreshCw } from "lucide-react";

function WorkspaceSwitcher({
  workspaces = [],
  activeWorkspace,
  onWorkspaceChange,
  onCreateWorkspace,
  isLoading = false,
  error = null,
  onRetry,
}) {
  const [isOpen, setIsOpen] = useState(false);

  const currentWorkspace = activeWorkspace || workspaces[0] || null;

  return (
    <div className="relative w-full">
      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-3 text-left transition hover:bg-muted"
      >
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-sm font-bold text-primary">
          {currentWorkspace?.name?.charAt(0).toUpperCase() || "W"}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground">
            {currentWorkspace?.name ||
              (isLoading ? "Loading workspaces..." : "No workspace")}
          </p>

          <p className="text-xs text-muted-foreground">
            {isLoading
              ? "Please wait"
              : currentWorkspace
                ? "Current workspace"
                : "Create your first workspace"}
          </p>
        </div>

        <ChevronsUpDown size={17} className="shrink-0 text-muted-foreground" />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 rounded-xl border border-border bg-card p-2 shadow-lg">
          <p className="px-2 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Your workspaces
          </p>

          {isLoading && (
            <p className="px-2 py-3 text-sm text-muted-foreground">
              Loading your workspaces...
            </p>
          )}

          {!isLoading && error && (
            <div className="px-2 py-3">
              <p className="text-sm text-destructive">{error}</p>

              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="mt-2 flex items-center gap-2 text-sm font-medium text-primary hover:opacity-80"
                >
                  <RefreshCw size={14} />
                  Try again
                </button>
              )}
            </div>
          )}

          {!isLoading && !error && workspaces.length === 0 && (
            <p className="px-2 py-3 text-sm text-muted-foreground">
              You haven't joined any workspaces yet.
            </p>
          )}

          {!isLoading && !error && workspaces.length > 0 && (
            <div role="listbox" aria-label="Select workspace">
              {workspaces.map((workspace) => {
                const isActive = workspace._id === currentWorkspace?._id;

                return (
                  <button
                    key={workspace._id}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onClick={() => {
                      onWorkspaceChange?.(workspace);
                      setIsOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-foreground hover:bg-muted"
                  >
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-xs font-semibold text-primary">
                      {workspace.name?.charAt(0).toUpperCase() || "W"}
                    </span>

                    <span className="flex-1 truncate">{workspace.name}</span>

                    {isActive && <Check size={16} className="text-primary" />}
                  </button>
                );
              })}
            </div>
          )}

          {onCreateWorkspace && (
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onCreateWorkspace();
              }}
              className="mt-1 flex w-full items-center gap-2 border-t border-border px-2 pt-3 pb-1 text-sm font-medium text-primary hover:opacity-80"
            >
              <Plus size={16} />
              Create workspace
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default WorkspaceSwitcher;
