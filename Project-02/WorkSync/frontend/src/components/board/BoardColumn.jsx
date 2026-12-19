import { Plus } from "lucide-react";

import TaskCard from "../task/TaskCard";

function BoardColumn({ column, tasks = [], onTaskClick, onAddTask }) {
  return (
    <section className="flex w-[290px] shrink-0 flex-col rounded-2xl border border-border bg-muted/30 sm:w-[320px]">
      <div className="flex items-center justify-between gap-3 border-b border-border p-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="size-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: column.color || "#64748b" }}
          />

          <h2 className="truncate text-sm font-semibold text-foreground">
            {column.name}
          </h2>

          <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
            {tasks.length}
          </span>
        </div>

        {onAddTask && (
          <button
            type="button"
            onClick={() => onAddTask(column)}
            title={`Add task to ${column.name}`}
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-primary/10 hover:text-primary"
          >
            <Plus size={17} />
          </button>
        )}
      </div>

      <div className="flex min-h-40 flex-1 flex-col gap-3 p-3">
        {tasks.length === 0 ? (
          <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-border px-3 py-8 text-center">
            <p className="text-xs text-muted-foreground">
              No tasks in this column yet.
            </p>
          </div>
        ) : (
          tasks.map((task) => (
            <TaskCard key={task._id} task={task} onClick={onTaskClick} />
          ))
        )}
      </div>
    </section>
  );
}

export default BoardColumn;
