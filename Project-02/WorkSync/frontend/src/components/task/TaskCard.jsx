import {
  CalendarDays,
  MessageCircle,
  UserRound,
  AlertCircle,
  GripVertical,
} from "lucide-react";

const PRIORITY_STYLES = {
  low: "bg-muted text-muted-foreground",
  medium: "bg-primary/10 text-primary",
  high: "bg-warning/10 text-warning",
  urgent: "bg-danger/10 text-danger",
};

function formatDate(date) {
  if (!date) return null;

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return null;

  return parsedDate.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
}

function TaskCard({
  task,
  onClick,
  draggable = false,
  onDragStart,
  onDragEnd,
  isDragging = false,
}) {
  const priority = task.priority || "medium";
  const dueDate = formatDate(task.dueDate);
  const isOverdue =
    task.dueDate &&
    new Date(task.dueDate).getTime() < new Date().setHours(0, 0, 0, 0) &&
    task.status !== "done";

  const assignees = Array.isArray(task.assignees) ? task.assignees : [];

  return (
    <button
      type="button"
      draggable={draggable}
      onClick={() => {
        if (!isDragging) onClick?.(task);
      }}
      onDragStart={(event) => onDragStart?.(event, task)}
      onDragEnd={onDragEnd}
      className={`w-full rounded-xl border border-border bg-card p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
        draggable ? "cursor-grab active:cursor-grabbing" : ""
      } ${isDragging ? "scale-[0.98] opacity-40 ring-2 ring-primary/40" : ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2">
          {draggable && (
            <GripVertical
              size={16}
              className="mt-0.5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          )}

          <h3 className="min-w-0 break-words text-sm font-semibold text-foreground">
            {task.title}
          </h3>
        </div>

        <span
          className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold capitalize ${
            PRIORITY_STYLES[priority] || PRIORITY_STYLES.medium
          }`}
        >
          {priority}
        </span>
      </div>

      {task.description && (
        <p className="mt-2 line-clamp-2 text-xs leading-5 text-muted-foreground">
          {task.description}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {dueDate && (
          <span
            className={`inline-flex items-center gap-1 text-xs ${
              isOverdue ? "font-medium text-danger" : "text-muted-foreground"
            }`}
          >
            {isOverdue ? <AlertCircle size={13} /> : <CalendarDays size={13} />}
            {dueDate}
          </span>
        )}

        {Array.isArray(task.comments) && task.comments.length > 0 && (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <MessageCircle size={13} />
            {task.comments.length}
          </span>
        )}

        <div className="ml-auto flex -space-x-2">
          {assignees.slice(0, 3).map((assignee) => (
            <div
              key={assignee._id || assignee.id}
              title={assignee.name || assignee.email || "Assigned member"}
              className="flex size-7 items-center justify-center overflow-hidden rounded-full border-2 border-card bg-primary/10 text-primary"
            >
              {assignee.avatar ? (
                <img
                  src={assignee.avatar}
                  alt=""
                  className="size-full object-cover"
                />
              ) : (
                <UserRound size={13} />
              )}
            </div>
          ))}

          {assignees.length > 3 && (
            <span className="flex size-7 items-center justify-center rounded-full border-2 border-card bg-muted text-[10px] font-semibold text-muted-foreground">
              +{assignees.length - 3}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

export default TaskCard;
