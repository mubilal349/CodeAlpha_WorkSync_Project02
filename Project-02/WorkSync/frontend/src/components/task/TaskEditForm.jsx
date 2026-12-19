import { useState } from "react";
import { Save, X } from "lucide-react";
import Button from "../common/Button";

const getId = (value) => {
  if (!value) return "";
  return String(value._id || value);
};

const toDateInputValue = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

// Convert a local calendar date into the ISO datetime expected by Zod.
const toIsoDate = (value) => {
  if (!value) return null;

  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) return null;

  return date.toISOString();
};

function TaskEditForm({
  task,
  columns = [],
  isSubmitting = false,
  error = "",
  onSubmit,
  onCancel,
}) {
  const [title, setTitle] = useState(task?.title || "");
  const [description, setDescription] = useState(task?.description || "");
  const [priority, setPriority] = useState(task?.priority || "medium");
  const [startDate, setStartDate] = useState(toDateInputValue(task?.startDate));
  const [dueDate, setDueDate] = useState(toDateInputValue(task?.dueDate));
  const [columnId, setColumnId] = useState(getId(task?.column));
  const [validationError, setValidationError] = useState("");

  const sortedColumns = [...columns].sort((a, b) => a.order - b.order);

  const handleSubmit = (event) => {
    event.preventDefault();
    setValidationError("");

    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();

    if (trimmedTitle.length < 2 || trimmedTitle.length > 150) {
      setValidationError("Title must contain between 2 and 150 characters.");
      return;
    }

    if (trimmedDescription.length > 5000) {
      setValidationError("Description cannot exceed 5000 characters.");
      return;
    }

    if (startDate && dueDate && dueDate < startDate) {
      setValidationError("Due date cannot be earlier than the start date.");
      return;
    }

    if (!columnId) {
      setValidationError("Please select a board column.");
      return;
    }

    onSubmit({
      title: trimmedTitle,
      description: trimmedDescription,
      priority,
      startDate: toIsoDate(startDate),
      dueDate: toIsoDate(dueDate),
      columnId,
    });
  };

  const inputClass =
    "w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="edit-task-title"
          className="mb-1.5 block text-sm font-medium text-foreground"
        >
          Task title
        </label>

        <input
          id="edit-task-title"
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={150}
          required
          className={inputClass}
          placeholder="Enter task title"
        />
      </div>

      <div>
        <label
          htmlFor="edit-task-description"
          className="mb-1.5 block text-sm font-medium text-foreground"
        >
          Description
        </label>

        <textarea
          id="edit-task-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={5000}
          rows={4}
          className={`${inputClass} resize-y`}
          placeholder="Describe this task..."
        />
      </div>

      <div>
        <label
          htmlFor="edit-task-priority"
          className="mb-1.5 block text-sm font-medium text-foreground"
        >
          Priority
        </label>

        <select
          id="edit-task-priority"
          value={priority}
          onChange={(event) => setPriority(event.target.value)}
          className={inputClass}
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
      </div>

      <div>
        <label
          htmlFor="edit-task-column"
          className="mb-1.5 block text-sm font-medium text-foreground"
        >
          Board column
        </label>

        <select
          id="edit-task-column"
          value={columnId}
          onChange={(event) => setColumnId(event.target.value)}
          className={inputClass}
          required
        >
          {sortedColumns.map((column) => (
            <option key={column._id} value={column._id}>
              {column.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="edit-task-start-date"
            className="mb-1.5 block text-sm font-medium text-foreground"
          >
            Start date
          </label>

          <input
            id="edit-task-start-date"
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor="edit-task-due-date"
            className="mb-1.5 block text-sm font-medium text-foreground"
          >
            Due date
          </label>

          <input
            id="edit-task-due-date"
            type="date"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
            min={startDate || undefined}
            className={inputClass}
          />
        </div>
      </div>

      {validationError && (
        <p className="text-sm text-danger">{validationError}</p>
      )}

      {error && <p className="text-sm text-danger">{error}</p>}

      <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          <X size={16} className="mr-1.5" />
          Cancel
        </Button>

        <Button type="submit" loading={isSubmitting}>
          <Save size={16} className="mr-1.5" />
          Save changes
        </Button>
      </div>
    </form>
  );
}

export default TaskEditForm;
