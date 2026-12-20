import { useState } from "react";
import { Plus } from "lucide-react";

import TaskCard from "../task/TaskCard";

function BoardColumn({
  column,
  tasks = [],
  onTaskClick,
  onAddTask,
  canDragTasks = false,
  draggedTaskId = null,
  onTaskDragStart,
  onTaskDragEnd,
  onTaskDrop,
}) {
  const [dropIndex, setDropIndex] = useState(null);

  const getDropIndex = (event, index) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const isBelow = event.clientY > bounds.top + bounds.height / 2;

    return index + (isBelow ? 1 : 0);
  };

  const handleDragOver = (event, index) => {
    if (!canDragTasks) return;

    event.preventDefault();
    event.stopPropagation();

    event.dataTransfer.dropEffect = "move";
    setDropIndex(index);
  };

  const handleDrop = (event, index) => {
    if (!canDragTasks) return;

    event.preventDefault();
    event.stopPropagation();

    const taskId = event.dataTransfer.getData("text/plain");

    if (taskId) {
      onTaskDrop?.(taskId, String(column._id), index);
    }

    setDropIndex(null);
  };

  const handleDragLeave = (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setDropIndex(null);
    }
  };

  return (
    <section
      className="flex w-[290px] shrink-0 flex-col rounded-2xl border border-border bg-muted/30 sm:w-[320px]"
      onDragOver={(event) => {
        if (canDragTasks && event.target === event.currentTarget) {
          event.preventDefault();
          event.dataTransfer.dropEffect = "move";
          setDropIndex(tasks.length);
        }
      }}
      onDrop={(event) => {
        if (event.target === event.currentTarget) {
          handleDrop(event, tasks.length);
        }
      }}
      onDragLeave={handleDragLeave}
    >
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

      <div
        className={`flex min-h-40 flex-1 flex-col gap-3 p-3 transition-colors ${
          dropIndex !== null ? "bg-primary/[0.03]" : ""
        }`}
        onDragOver={(event) => {
          if (!canDragTasks) return;

          event.preventDefault();
          event.dataTransfer.dropEffect = "move";

          if (event.target === event.currentTarget) {
            setDropIndex(tasks.length);
          }
        }}
        onDrop={(event) => {
          if (event.target === event.currentTarget) {
            handleDrop(event, tasks.length);
          }
        }}
      >
        {tasks.length === 0 ? (
          <div
            className={`flex min-h-32 flex-1 items-center justify-center rounded-xl border border-dashed px-3 py-8 text-center transition-colors ${
              dropIndex !== null
                ? "border-primary bg-primary/5"
                : "border-border"
            }`}
            onDragOver={(event) => handleDragOver(event, 0)}
            onDrop={(event) => handleDrop(event, 0)}
          >
            <p className="text-xs text-muted-foreground">
              {canDragTasks
                ? "Drop a task here or add a new one."
                : "No tasks in this column yet."}
            </p>
          </div>
        ) : (
          <>
            {tasks.map((task, index) => {
              const isDragging = draggedTaskId === String(task._id);

              return (
                <div
                  key={task._id}
                  className="relative"
                  onDragOver={(event) => {
                    if (!canDragTasks) return;

                    event.preventDefault();
                    event.stopPropagation();

                    const nextIndex = getDropIndex(event, index);

                    event.dataTransfer.dropEffect = "move";
                    setDropIndex(nextIndex);
                  }}
                  onDrop={(event) => {
                    const nextIndex = getDropIndex(event, index);
                    handleDrop(event, nextIndex);
                  }}
                >
                  {dropIndex === index && canDragTasks && (
                    <div className="absolute -top-2 right-0 left-0 z-10 h-1 rounded-full bg-primary shadow-sm" />
                  )}

                  <TaskCard
                    task={task}
                    onClick={onTaskClick}
                    draggable={canDragTasks}
                    onDragStart={onTaskDragStart}
                    onDragEnd={() => {
                      setDropIndex(null);
                      onTaskDragEnd?.();
                    }}
                    isDragging={isDragging}
                  />

                  {dropIndex === index + 1 &&
                    canDragTasks &&
                    index === tasks.length - 1 && (
                      <div className="absolute -bottom-2 right-0 left-0 z-10 h-1 rounded-full bg-primary shadow-sm" />
                    )}
                </div>
              );
            })}

            <div
              className="min-h-8 flex-1 rounded-lg"
              onDragOver={(event) => handleDragOver(event, tasks.length)}
              onDrop={(event) => handleDrop(event, tasks.length)}
            />
          </>
        )}
      </div>
    </section>
  );
}

export default BoardColumn;
