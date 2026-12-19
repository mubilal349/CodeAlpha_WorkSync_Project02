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
  AlertCircle,
  Pencil,
} from "lucide-react";

import TaskActivity from "./TaskActivity";
import TaskComments from "./TaskComments";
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
  canEditTask = false,
  onTaskUpdated,
}) {
  const [activeTab, setActiveTab] = useState("comments");
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editError, setEditError] = useState("");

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

      // Update the task's editable fields first.
      let updatedTask = await taskService.updateTask(
        workspaceId,
        projectId,
        task._id,
        taskData,
      );

      updatedTask = updatedTask?.task || updatedTask;

      // Move the task only when its selected column has changed.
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

  return (
    <div className="space-y-6">
      {canEditTask && (
        <div className="flex justify-end">
          {!isEditing && (
            <button
              type="button"
              onClick={() => {
                setEditError("");
                setIsEditing(true);
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition hover:bg-muted"
            >
              <Pencil size={15} />
              Edit task
            </button>
          )}
        </div>
      )}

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
        </DetailItem>
      </div>

      {/* Task timestamps */}
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
        {task.createdAt && <p>Created: {formatDate(task.createdAt)}</p>}

        {task.updatedAt && <p>Last updated: {formatDate(task.updatedAt)}</p>}

        {task.completedAt && <p>Completed: {formatDate(task.completedAt)}</p>}
      </div>

      {/* Comments and activity */}
      <section className="border-t border-border pt-5">
        <div className="mb-5 flex items-center gap-1 border-b border-border">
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
        </div>

        {activeTab === "comments" ? (
          <TaskComments
            workspaceId={workspaceId}
            projectId={projectId}
            taskId={task._id}
          />
        ) : (
          <TaskActivity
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
