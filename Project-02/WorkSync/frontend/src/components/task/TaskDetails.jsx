import { useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  CircleDot,
  Clock3,
  Flag,
  UserRound,
  Users,
  Activity,
  MessageCircle,
  Paperclip,
  AlertCircle,
  Pencil,
  Trash2,
  AlertTriangle,
  X,
} from "lucide-react";

import TaskAssigneeManager from "./TaskAssigneeManager";
import TaskActivity from "./TaskActivity";
import TaskComments from "./TaskComments";
import TaskAttachments from "./TaskAttachments";
import TaskEditForm from "./TaskEditForm";
import taskService from "../../services/taskService";

const priorityStyles = {
  low: "bg-muted text-muted-foreground",
  medium: "bg-info/10 text-info",
  high: "bg-warning/10 text-warning",
  urgent: "bg-danger/10 text-danger",
};

const statusLabels = {
  todo: "To do",
  in_progress: "In progress",
  done: "Completed",
};

const statusStyles = {
  todo: "bg-muted text-muted-foreground",
  in_progress: "bg-primary/10 text-primary",
  done: "bg-success/10 text-success",
};

const formatDate = (date) => {
  if (!date) return "Not set";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not set";
  }

  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsedDate);
};

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "U";

const getId = (value) => {
  if (!value) return "";
  return String(value._id || value);
};

function DetailItem({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 rounded-lg bg-muted p-2 text-muted-foreground">
        <Icon size={16} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <div className="mt-1 text-sm text-foreground">{children}</div>
      </div>
    </div>
  );
}

function UserAvatar({ user, size = "md" }) {
  const sizeClasses = size === "sm" ? "size-7 text-[10px]" : "size-9 text-xs";

  return (
    <div
      className={`${sizeClasses} flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-muted font-semibold text-muted-foreground`}
      title={user?.name || user?.email || "User"}
    >
      {user?.avatar ? (
        <img
          src={user.avatar}
          alt={user.name || "User"}
          className="size-full object-cover"
        />
      ) : (
        getInitials(user?.name || user?.email || "")
      )}
    </div>
  );
}

function TaskDetails({
  task,
  workspaceId,
  projectId,
  columns = [],
  members = [],
  canEditTask = false,
  onTaskUpdated,
  onTaskDeleted,
  commentEvent,
}) {
  const [activeTab, setActiveTab] = useState("comments");
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editError, setEditError] = useState("");
  const [isManagingAssignees, setIsManagingAssignees] = useState(false);

  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  if (!task) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
        <AlertCircle size={32} className="text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          Task details are unavailable.
        </p>
      </div>
    );
  }

  const priority = task.priority || "medium";
  const status = task.status || "todo";
  const assignees = Array.isArray(task.assignees) ? task.assignees : [];

  const handleEditSubmit = async (values) => {
    setIsSaving(true);
    setEditError("");

    try {
      const { columnId, ...taskData } = values;

      let updatedTask = await taskService.updateTask(
        workspaceId,
        projectId,
        task._id,
        taskData,
      );

      updatedTask = updatedTask?.task || updatedTask;

      const currentColumnId = getId(task.column);

      if (columnId !== currentColumnId) {
        const movedTask = await taskService.moveTask(
          workspaceId,
          projectId,
          task._id,
          columnId,
        );

        updatedTask = movedTask?.task || movedTask;
      }

      await onTaskUpdated?.(updatedTask);

      setIsEditing(false);
      setEditError("");
    } catch (error) {
      setEditError(
        error?.response?.data?.message ||
          error?.message ||
          "Unable to update this task. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteTask = async () => {
    if (isDeleting || !canEditTask) return;

    setIsDeleting(true);
    setDeleteError("");

    try {
      await taskService.deleteTask(workspaceId, projectId, task._id);

      await onTaskDeleted?.(task._id);
    } catch (error) {
      setDeleteError(
        error?.response?.data?.message ||
          error?.message ||
          "Unable to delete this task. Please try again.",
      );

      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Task actions */}
      {canEditTask && (
        <div className="flex flex-wrap items-center justify-end gap-2">
          {!isEditing && (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditError("");
                  setIsEditing(true);
                  setShowDeleteConfirmation(false);
                }}
                disabled={isDeleting}
                className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Pencil size={15} />
                Edit task
              </button>

              <button
                type="button"
                onClick={() => {
                  setDeleteError("");
                  setShowDeleteConfirmation(true);
                }}
                disabled={isDeleting}
                className="inline-flex items-center gap-2 rounded-lg border border-danger/30 px-3 py-2 text-sm font-medium text-danger transition hover:bg-danger/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash2 size={15} />
                Delete task
              </button>
            </>
          )}
        </div>
      )}

      {/* Delete confirmation */}
      {showDeleteConfirmation && (
        <section
          className="rounded-xl border border-danger/30 bg-danger/5 p-4"
          role="alertdialog"
          aria-labelledby="delete-task-title"
          aria-describedby="delete-task-description"
        >
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-danger/10 text-danger">
              <AlertTriangle size={20} />
            </div>

            <div className="min-w-0 flex-1">
              <h3
                id="delete-task-title"
                className="font-semibold text-foreground"
              >
                Delete this task?
              </h3>

              <p
                id="delete-task-description"
                className="mt-1 text-sm leading-6 text-muted-foreground"
              >
                Are you sure you want to delete{" "}
                <span className="font-semibold text-foreground">
                  "{task.title}"
                </span>
                ? This task will be removed from the active board. Its
                historical record will be preserved.
              </p>

              {deleteError && (
                <p className="mt-3 text-sm text-danger" role="alert">
                  {deleteError}
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteConfirmation(false);
                    setDeleteError("");
                  }}
                  disabled={isDeleting}
                  className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition hover:bg-muted disabled:opacity-50"
                >
                  <X size={15} />
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleDeleteTask}
                  disabled={isDeleting}
                  className="inline-flex items-center gap-2 rounded-lg bg-danger px-3 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Trash2 size={15} />
                  {isDeleting ? "Deleting..." : "Yes, delete task"}
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Edit task form */}
      {isEditing && (
        <section className="space-y-4 rounded-xl border border-border bg-background p-4">
          <div>
            <h3 className="font-semibold text-foreground">Edit task</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Update task information and its board column.
            </p>
          </div>

          <TaskEditForm
            task={task}
            columns={columns}
            isSubmitting={isSaving}
            error={editError}
            onSubmit={handleEditSubmit}
            onCancel={() => {
              if (!isSaving) {
                setIsEditing(false);
                setEditError("");
              }
            }}
          />
        </section>
      )}

      {isManagingAssignees && canEditTask && (
        <TaskAssigneeManager
          task={task}
          members={members}
          workspaceId={workspaceId}
          projectId={projectId}
          onTaskUpdated={onTaskUpdated}
          onCancel={() => setIsManagingAssignees(false)}
        />
      )}

      {/* Task overview */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              statusStyles[status] || statusStyles.todo
            }`}
          >
            {status === "done" ? (
              <CheckCircle2 size={13} />
            ) : (
              <CircleDot size={13} />
            )}
            {statusLabels[status] || status}
          </span>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold capitalize ${
              priorityStyles[priority] || priorityStyles.medium
            }`}
          >
            <Flag size={12} />
            {priority} priority
          </span>
        </div>

        <h2 className="break-words text-xl font-bold text-foreground sm:text-2xl">
          {task.title}
        </h2>

        <div className="min-h-12 whitespace-pre-wrap break-words text-sm leading-6 text-muted-foreground">
          {task.description?.trim() || "No description has been added."}
        </div>
      </section>

      {/* Task information */}
      <div className="grid grid-cols-1 gap-5 rounded-xl border border-border bg-background p-4 sm:grid-cols-2">
        <DetailItem icon={CalendarDays} label="Start date">
          {formatDate(task.startDate)}
        </DetailItem>

        <DetailItem icon={Clock3} label="Due date">
          {formatDate(task.dueDate)}
        </DetailItem>

        <DetailItem icon={UserRound} label="Created by">
          <div className="flex min-w-0 items-center gap-2">
            <UserAvatar user={task.createdBy} size="sm" />
            <div className="min-w-0">
              <p className="truncate font-medium">
                {task.createdBy?.name || "Unknown user"}
              </p>
              {task.createdBy?.email && (
                <p className="truncate text-xs text-muted-foreground">
                  {task.createdBy.email}
                </p>
              )}
            </div>
          </div>
        </DetailItem>

        <DetailItem icon={Users} label={`Assignees (${assignees.length})`}>
          <div className="space-y-3">
            {assignees.length > 0 ? (
              <div className="space-y-2">
                {assignees.map((assignee) => (
                  <div
                    key={assignee._id}
                    className="flex min-w-0 items-center gap-2"
                  >
                    <UserAvatar user={assignee} size="sm" />

                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {assignee.name || "Unnamed user"}
                      </p>

                      {assignee.email && (
                        <p className="truncate text-xs text-muted-foreground">
                          {assignee.email}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <span className="text-muted-foreground">Unassigned</span>
            )}

            {canEditTask && (
              <button
                type="button"
                onClick={() => setIsManagingAssignees(true)}
                className="text-xs font-semibold text-primary transition hover:underline"
              >
                Manage assignees
              </button>
            )}
          </div>
        </DetailItem>
      </div>

      {/* Task timestamps */}
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
        {task.createdAt && <p>Created: {formatDate(task.createdAt)}</p>}
        {task.updatedAt && <p>Last updated: {formatDate(task.updatedAt)}</p>}
        {task.completedAt && <p>Completed: {formatDate(task.completedAt)}</p>}
      </div>

      {/* Comments, activity and attachments */}
      <section className="border-t border-border pt-5">
        <div className="mb-5 flex flex-wrap items-center gap-1 border-b border-border">
          <button
            type="button"
            onClick={() => setActiveTab("comments")}
            className={`inline-flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition-colors ${
              activeTab === "comments"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <MessageCircle size={16} />
            Comments
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("activity")}
            className={`inline-flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition-colors ${
              activeTab === "activity"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Activity size={16} />
            Activity
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("attachments")}
            className={`inline-flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition-colors ${
              activeTab === "attachments"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Paperclip size={16} />
            Attachments
          </button>
        </div>

        {activeTab === "comments" && (
          <TaskComments
            key={task._id}
            workspaceId={workspaceId}
            projectId={projectId}
            taskId={task._id}
            commentEvent={commentEvent}
          />
        )}

        {activeTab === "activity" && (
          <TaskActivity
            workspaceId={workspaceId}
            projectId={projectId}
            taskId={task._id}
          />
        )}

        {activeTab === "attachments" && (
          <TaskAttachments
            key={task._id}
            workspaceId={workspaceId}
            projectId={projectId}
            taskId={task._id}
          />
        )}
      </section>
    </div>
  );
}

export default TaskDetails;
