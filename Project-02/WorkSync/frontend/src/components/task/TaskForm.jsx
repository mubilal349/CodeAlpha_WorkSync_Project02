import { useEffect, useState } from "react";
import { CalendarDays, ClipboardList, UserRound } from "lucide-react";

import Button from "../common/Button";

const PRIORITIES = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

function getMemberUser(member) {
  return member?.user && typeof member.user === "object" ? member.user : null;
}

function getMemberUserId(member) {
  const user = getMemberUser(member);
  return user?._id || user?.id || member?.user || "";
}

function toIsoDate(dateValue) {
  if (!dateValue) return null;

  return new Date(`${dateValue}T00:00:00.000Z`).toISOString();
}

function TaskForm({
  column,
  members = [],
  isSubmitting = false,
  error = "",
  onSubmit,
  onCancel,
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("medium");
  const [startDate, setStartDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [assignees, setAssignees] = useState([]);
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    setValidationError("");
  }, [title, description, priority, startDate, dueDate, assignees]);

  const handleAssigneeChange = (userId) => {
    setAssignees((current) =>
      current.includes(userId)
        ? current.filter((id) => id !== userId)
        : [...current, userId],
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setValidationError("");

    const trimmedTitle = title.trim();

    if (trimmedTitle.length < 2) {
      setValidationError("Task title must contain at least 2 characters.");
      return;
    }

    if (trimmedTitle.length > 150) {
      setValidationError("Task title cannot exceed 150 characters.");
      return;
    }

    if (startDate && dueDate && dueDate < startDate) {
      setValidationError("Due date cannot be earlier than start date.");
      return;
    }

    const payload = {
      title: trimmedTitle,
      description: description.trim(),
      columnId: column._id,
      priority,
      assignees,
      startDate: toIsoDate(startDate),
      dueDate: toIsoDate(dueDate),
    };

    await onSubmit?.(payload);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label
          htmlFor="task-title"
          className="mb-2 block text-sm font-medium text-foreground"
        >
          Task title <span className="text-danger">*</span>
        </label>

        <input
          id="task-title"
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="e.g. Design the dashboard"
          minLength={2}
          maxLength={150}
          required
          autoFocus
          className="w-full rounded-xl border border-border bg-background px-3.5 py-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
        />

        <p className="mt-1 text-right text-xs text-muted-foreground">
          {title.length}/150
        </p>
      </div>

      <div>
        <label
          htmlFor="task-description"
          className="mb-2 block text-sm font-medium text-foreground"
        >
          Description
        </label>

        <textarea
          id="task-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Describe what needs to be done..."
          rows={4}
          maxLength={5000}
          className="w-full resize-y rounded-xl border border-border bg-background px-3.5 py-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
        />

        <p className="mt-1 text-right text-xs text-muted-foreground">
          {description.length}/5000
        </p>
      </div>

      <div>
        <label
          htmlFor="task-priority"
          className="mb-2 block text-sm font-medium text-foreground"
        >
          Priority
        </label>

        <select
          id="task-priority"
          value={priority}
          onChange={(event) => setPriority(event.target.value)}
          className="w-full rounded-xl border border-border bg-background px-3.5 py-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
        >
          {PRIORITIES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="task-start-date"
            className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground"
          >
            <CalendarDays size={15} className="text-muted-foreground" />
            Start date
          </label>

          <input
            id="task-start-date"
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div>
          <label
            htmlFor="task-due-date"
            className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground"
          >
            <CalendarDays size={15} className="text-muted-foreground" />
            Due date
          </label>

          <input
            id="task-due-date"
            type="date"
            value={dueDate}
            min={startDate || undefined}
            onChange={(event) => setDueDate(event.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center gap-2">
          <UserRound size={16} className="text-muted-foreground" />
          <label className="text-sm font-medium text-foreground">
            Assign members
          </label>
          <span className="text-xs text-muted-foreground">(Optional)</span>
        </div>

        {members.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border px-3 py-4 text-sm text-muted-foreground">
            No project members are available for assignment.
          </p>
        ) : (
          <div className="max-h-44 space-y-1 overflow-y-auto rounded-xl border border-border p-2">
            {members.map((member) => {
              const memberUser = getMemberUser(member);
              const userId = getMemberUserId(member);

              if (!userId) return null;

              const isSelected = assignees.includes(String(userId));
              const memberName =
                memberUser?.name || memberUser?.email || "Project member";

              return (
                <label
                  key={String(userId)}
                  className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 transition hover:bg-muted"
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => handleAssigneeChange(String(userId))}
                    className="size-4 rounded border-border accent-primary"
                  />

                  <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {memberUser?.avatar ? (
                      <img
                        src={memberUser.avatar}
                        alt=""
                        className="size-full object-cover"
                      />
                    ) : (
                      memberName.charAt(0).toUpperCase()
                    )}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-foreground">
                      {memberName}
                    </span>
                    {memberUser?.email && memberUser?.name && (
                      <span className="block truncate text-xs text-muted-foreground">
                        {memberUser.email}
                      </span>
                    )}
                  </span>
                </label>
              );
            })}
          </div>
        )}

        <p className="mt-2 text-xs text-muted-foreground">
          {assignees.length} member{assignees.length === 1 ? "" : "s"} selected
        </p>
      </div>

      {validationError && (
        <p
          className="rounded-lg border border-danger/20 bg-danger/5 px-3 py-2.5 text-sm text-danger"
          role="alert"
        >
          {validationError}
        </p>
      )}

      {error && (
        <p
          className="rounded-lg border border-danger/20 bg-danger/5 px-3 py-2.5 text-sm text-danger"
          role="alert"
        >
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 border-t border-border pt-4 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="secondary"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </Button>

        <Button
          type="submit"
          disabled={isSubmitting || !title.trim()}
          loading={isSubmitting}
        >
          <ClipboardList size={16} />
          Create task
        </Button>
      </div>
    </form>
  );
}

export default TaskForm;
