import { LayoutDashboard } from "lucide-react";

import BoardColumn from "./BoardColumn";

function Board({ board, tasks = [], onTaskClick, onAddTask }) {
  const columns = [...(board?.columns || [])].sort(
    (first, second) => first.order - second.order,
  );

  if (columns.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
        <LayoutDashboard size={30} className="mx-auto text-muted-foreground" />
        <h2 className="mt-3 text-base font-semibold text-foreground">
          No board columns
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          This board does not have any columns yet.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto pb-4">
      <div className="flex min-h-[420px] items-start gap-4">
        {columns.map((column) => {
          const columnTasks = tasks.filter(
            (task) => String(task.column) === String(column._id),
          );

          return (
            <BoardColumn
              key={column._id}
              column={column}
              tasks={columnTasks}
              onTaskClick={onTaskClick}
              onAddTask={onAddTask}
            />
          );
        })}
      </div>
    </div>
  );
}

export default Board;
