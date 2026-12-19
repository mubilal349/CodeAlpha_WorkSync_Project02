import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ListTodo,
  RefreshCw,
  Search,
  X,
} from "lucide-react";

import taskService from "../../services/taskService";

import Card from "../../components/common/Card";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import Loader from "../../components/common/Loader";
import EmptyState from "../../components/common/EmptyState";
import TaskCard from "../../components/task/TaskCard";

const PAGE_SIZE = 12;

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "todo", label: "To Do" },
  { value: "in_progress", label: "In Progress" },
  { value: "done", label: "Done" },
  { value: "overdue", label: "Overdue" },
];

const PRIORITY_OPTIONS = [
  { value: "", label: "All priorities" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    "Unable to load your tasks. Please try again."
  );
}

function getStatusLabel(status) {
  const labels = {
    todo: "To Do",
    in_progress: "In Progress",
    done: "Done",
  };

  return labels[status] || status || "Unknown";
}

function getStatusClasses(status) {
  const styles = {
    todo: "bg-muted text-muted-foreground",
    in_progress: "bg-primary/10 text-primary",
    done: "bg-success/10 text-success",
  };

  return styles[status] || styles.todo;
}

function SummaryCard({ title, value, description, icon: Icon }) {
  return (
    <Card padding="md" className="min-w-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>

          <p className="mt-3 text-3xl font-bold tracking-tight text-foreground">
            {value}
          </p>

          <p className="mt-1 text-xs text-muted-foreground">{description}</p>
        </div>

        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon size={21} />
        </div>
      </div>
    </Card>
  );
}

function MyTasksPage() {
  const navigate = useNavigate();

  const [tasks, setTasks] = useState([]);

  const [summary, setSummary] = useState({
    total: 0,
    todo: 0,
    inProgress: 0,
    completed: 0,
    overdue: 0,
  });

  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 0,
  });

  const [projectOptions, setProjectOptions] = useState([]);

  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [projectId, setProjectId] = useState("");

  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");

  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadTasks = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const result = await taskService.getMyTasks({
        status: status || undefined,
        priority: priority || undefined,
        projectId: projectId || undefined,
        search: appliedSearch || undefined,
        page,
        limit: PAGE_SIZE,
      });

      setTasks(Array.isArray(result?.tasks) ? result.tasks : []);

      setSummary({
        total: result?.summary?.total || 0,
        todo: result?.summary?.todo || 0,
        inProgress: result?.summary?.inProgress || 0,
        completed: result?.summary?.completed || 0,
        overdue: result?.summary?.overdue || 0,
      });

      setPagination(
        result?.pagination || {
          page,
          limit: PAGE_SIZE,
          total: 0,
          totalPages: 0,
        },
      );

      const discoveredProjects = (result?.tasks || [])
        .filter((task) => task.project?._id && task.project?.name)
        .map((task) => ({
          id: task.project._id,
          name: task.project.name,
        }));

      setProjectOptions((previous) => {
        const projects = new Map(
          previous.map((project) => [project.id, project]),
        );

        discoveredProjects.forEach((project) => {
          projects.set(project.id, project);
        });

        return Array.from(projects.values()).sort((a, b) =>
          a.name.localeCompare(b.name),
        );
      });
    } catch (requestError) {
      setTasks([]);
      setError(getErrorMessage(requestError));
    } finally {
      setIsLoading(false);
    }
  }, [status, priority, projectId, appliedSearch, page]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks, refreshKey]);

  const handleRefresh = () => {
    if (isLoading) return;

    setRefreshKey((value) => value + 1);
  };

  const hasActiveFilters = Boolean(
    status || priority || projectId || appliedSearch,
  );

  const visibleRange = useMemo(() => {
    if (!pagination.total) return "No tasks";

    const start = (pagination.page - 1) * pagination.limit + 1;
    const end = Math.min(pagination.page * pagination.limit, pagination.total);

    return `Showing ${start}–${end} of ${pagination.total} tasks`;
  }, [pagination]);

  const handleSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setAppliedSearch(search.trim());
  };

  const handleClearFilters = () => {
    setStatus("");
    setPriority("");
    setProjectId("");
    setSearch("");
    setAppliedSearch("");
    setPage(1);
  };

  const handleTaskClick = (task) => {
    const taskProjectId =
      typeof task.project === "object" ? task.project?._id : task.project;

    if (taskProjectId) {
      navigate(`/projects/${taskProjectId}/board`);
    }
  };

  // Full-page loading screen for initial load and refresh.
  if (isLoading) {
    return (
      <div className="flex min-h-[calc(100vh-80px)] items-center justify-center">
        <Loader label="Loading your tasks..." size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-primary">
            <ListTodo size={17} />
            Personal workspace
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            My Tasks
          </h1>

          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            View and track tasks assigned to you across your accessible
            projects.
          </p>
        </div>

        <Button variant="outline" onClick={handleRefresh} disabled={isLoading}>
          <RefreshCw size={16} />
          Refresh
        </Button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total assigned"
          value={summary.total}
          description="Tasks assigned to you"
          icon={ListTodo}
        />

        <SummaryCard
          title="To Do"
          value={summary.todo}
          description="Waiting to be started"
          icon={Clock3}
        />

        <SummaryCard
          title="In Progress"
          value={summary.inProgress}
          description="Currently being worked on"
          icon={AlertCircle}
        />

        <SummaryCard
          title="Completed"
          value={summary.completed}
          description="Successfully completed"
          icon={CheckCircle2}
        />
      </div>

      {/* Overdue indicator */}
      <Card padding="md" className="border-danger/20">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-danger/10 text-danger">
            <CalendarDays size={19} />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">
              Overdue tasks
            </p>

            <p className="mt-0.5 text-xs text-muted-foreground">
              Tasks past their due date that are not completed.
            </p>
          </div>

          <p className="text-2xl font-bold text-danger tabular-nums">
            {summary.overdue}
          </p>
        </div>
      </Card>

      {/* Filters */}
      <Card
        title="Find your tasks"
        description="Search and filter your assigned tasks."
      >
        <form onSubmit={handleSearch} className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
            <div className="min-w-0 flex-1">
              <Input
                label="Search tasks"
                placeholder="Search by task title or description..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <Button type="submit" className="shrink-0">
              <Search size={16} />
              Search
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <div className="space-y-1.5">
              <label
                htmlFor="my-tasks-status"
                className="block text-sm font-medium text-foreground"
              >
                Status
              </label>

              <select
                id="my-tasks-status"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPage(1);
                }}
                className="h-11 w-full rounded-xl border border-border bg-card px-3.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="my-tasks-priority"
                className="block text-sm font-medium text-foreground"
              >
                Priority
              </label>

              <select
                id="my-tasks-priority"
                value={priority}
                onChange={(event) => {
                  setPriority(event.target.value);
                  setPage(1);
                }}
                className="h-11 w-full rounded-xl border border-border bg-card px-3.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
              >
                {PRIORITY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="my-tasks-project"
                className="block text-sm font-medium text-foreground"
              >
                Project
              </label>

              <select
                id="my-tasks-project"
                value={projectId}
                onChange={(event) => {
                  setProjectId(event.target.value);
                  setPage(1);
                }}
                className="h-11 w-full rounded-xl border border-border bg-card px-3.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
              >
                <option value="">All projects</option>

                {projectOptions.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {hasActiveFilters && (
            <div className="flex justify-end">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearFilters}
              >
                <X size={15} />
                Clear filters
              </Button>
            </div>
          )}
        </form>
      </Card>

      {/* Task list */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Assigned to me
            </h2>

            <p className="mt-1 text-xs text-muted-foreground">{visibleRange}</p>
          </div>
        </div>

        {error ? (
          <Card padding="lg">
            <EmptyState
              icon={AlertCircle}
              title="Couldn't load your tasks"
              description={error}
              actionLabel="Try again"
              onAction={handleRefresh}
            />
          </Card>
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={ListTodo}
            title={
              hasActiveFilters ? "No matching tasks" : "No tasks assigned yet"
            }
            description={
              hasActiveFilters
                ? "Try changing your search or filters to find your tasks."
                : "When someone assigns a task to you, it will appear here."
            }
            actionLabel={hasActiveFilters ? "Clear filters" : undefined}
            onAction={hasActiveFilters ? handleClearFilters : undefined}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {tasks.map((task) => {
                const projectName =
                  typeof task.project === "object"
                    ? task.project?.name
                    : "Project";

                const workspaceName =
                  typeof task.workspace === "object"
                    ? task.workspace?.name
                    : "";

                return (
                  <div key={task._id} className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-foreground">
                          {projectName || "Project"}
                        </p>

                        {workspaceName && (
                          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                            {workspaceName}
                          </p>
                        )}
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${getStatusClasses(task.status)}`}
                      >
                        {getStatusLabel(task.status)}
                      </span>
                    </div>

                    <TaskCard task={task} onClick={handleTaskClick} />
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row">
                <p className="text-xs text-muted-foreground">
                  Page {pagination.page} of {pagination.totalPages}
                </p>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1 || isLoading}
                    onClick={() => setPage((current) => current - 1)}
                  >
                    Previous
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= pagination.totalPages || isLoading}
                    onClick={() => setPage((current) => current + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

export default MyTasksPage;
