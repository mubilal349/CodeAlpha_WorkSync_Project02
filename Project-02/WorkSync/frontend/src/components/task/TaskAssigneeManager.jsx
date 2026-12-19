import { useEffect, useState } from "react";
import { Users, Save, X, LoaderCircle, AlertCircle } from "lucide-react";

import Button from "../common/Button";
import taskService from "../../services/taskService";

function getMemberUser(member) {
  return member?.user && typeof member.user === "object" ? member.user : null;
}

function getMemberUserId(member) {
  const user = getMemberUser(member);

  return String(user?._id || user?.id || member?.user || "");
}

function getInitials(name = "") {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("") || "U"
  );
}

function TaskAssigneeManager({
  task,
  members = [],
  workspaceId,
  projectId,
  onTaskUpdated,
  onCancel,
}) {
  const [selectedAssignees, setSelectedAssignees] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setSelectedAssignees(
      (task.assignees || [])
        .map((assignee) => String(assignee?._id || assignee?.id || assignee))
        .filter(Boolean),
    );
  }, [task]);

  const handleToggle = (userId) => {
    setSelectedAssignees((current) =>
      current.includes(userId)
        ? current.filter((id) => id !== userId)
        : [...current, userId],
    );

    setError("");
  };

  const handleSave = async () => {
    if (isSaving) return;

    if (selectedAssignees.length > 20) {
      setError("A task cannot have more than 20 assignees.");
      return;
    }

    setIsSaving(true);
    setError("");

    try {
      const result = await taskService.assignTask(
        workspaceId,
        projectId,
        task._id,
        selectedAssignees,
      );

      const updatedTask = result?.task || result;

      await onTaskUpdated?.(updatedTask);
      onCancel?.();
    } catch (requestError) {
      setError(
        requestError?.response?.data?.message ||
          requestError?.message ||
          "Unable to update task assignments. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="mt-4 space-y-4 rounded-xl border border-border bg-muted/20 p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Users size={17} className="text-primary" />
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Manage assignees
            </h3>
            <p className="text-xs text-muted-foreground">
              Select project members responsible for this task.
            </p>
          </div>
        </div>

        <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
          {selectedAssignees.length}/20
        </span>
      </div>

      {members.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-3 py-4 text-sm text-muted-foreground">
          No project members are available for assignment.
        </p>
      ) : (
        <div className="max-h-60 space-y-1 overflow-y-auto">
          {members.map((member) => {
            const memberUser = getMemberUser(member);
            const userId = getMemberUserId(member);

            if (!userId || !memberUser) return null;

            const isSelected = selectedAssignees.includes(userId);

            const memberName =
              memberUser.name || memberUser.email || "Project member";

            const isDisabled = !isSelected && selectedAssignees.length >= 20;

            return (
              <label
                key={userId}
                className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 transition ${
                  isSelected
                    ? "border-primary/30 bg-primary/5"
                    : "border-transparent hover:bg-muted"
                } ${
                  isDisabled
                    ? "cursor-not-allowed opacity-50"
                    : "cursor-pointer"
                }`}
              >
                <input
                  type="checkbox"
                  checked={isSelected}
                  disabled={isSaving || isDisabled}
                  onChange={() => handleToggle(userId)}
                  className="size-4 rounded border-border accent-primary"
                />

                <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-xs font-semibold text-primary">
                  {memberUser.avatar ? (
                    <img
                      src={memberUser.avatar}
                      alt=""
                      className="size-full object-cover"
                    />
                  ) : (
                    getInitials(memberName)
                  )}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-foreground">
                    {memberName}
                  </span>

                  {memberUser.email && (
                    <span className="block truncate text-xs text-muted-foreground">
                      {memberUser.email}
                    </span>
                  )}
                </span>

                {isSelected && (
                  <span className="text-xs font-medium text-primary">
                    Assigned
                  </span>
                )}
              </label>
            );
          })}
        </div>
      )}

      {error && (
        <div
          className="flex items-start gap-2 rounded-lg border border-danger/20 bg-danger/5 px-3 py-2.5 text-sm text-danger"
          role="alert"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      <div className="flex flex-col-reverse gap-2 border-t border-border pt-3 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="secondary"
          onClick={onCancel}
          disabled={isSaving}
        >
          <X size={15} />
          Cancel
        </Button>

        <Button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          loading={isSaving}
        >
          {isSaving ? (
            <LoaderCircle size={15} className="animate-spin" />
          ) : (
            <Save size={15} />
          )}
          Save assignments
        </Button>
      </div>
    </section>
  );
}

export default TaskAssigneeManager;
