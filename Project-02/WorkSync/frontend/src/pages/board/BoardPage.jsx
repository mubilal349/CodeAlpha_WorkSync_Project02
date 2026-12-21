import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  LayoutDashboard,
  RefreshCw,
  Plus,
  AlertCircle,
  FolderKanban,
  Wifi,
  WifiOff,
  Users,
} from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

import useWorkspaceStore from "../../stores/workspaceStore";
import useAuth from "../../hooks/useAuth";
import useSocket from "../../hooks/useSocket";

import projectService from "../../services/projectService";
import boardService from "../../services/boardService";
import taskService from "../../services/taskService";

import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Loader from "../../components/common/Loader";
import Modal from "../../components/common/Modal";

import Board from "../../components/board/Board";
import TaskForm from "../../components/task/TaskForm";
import TaskDetails from "../../components/task/TaskDetails";

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    "Unable to complete the requested operation."
  );
}

function getUserId(user) {
  return user?._id || user?.id || "";
}

function getManagerId(project) {
  return project?.manager?._id || project?.manager || "";
}

function getMemberUserId(member) {
  return member?.user?._id || member?.user?.id || member?.user || "";
}

function getTaskId(task) {
  return task?._id ? String(task._id) : "";
}

function getColumnId(column) {
  if (!column) return "";

  if (typeof column === "object") {
    return String(column._id || column.id || "");
  }

  return String(column);
}

function getTaskOrder(task) {
  return Number.isFinite(Number(task?.order)) ? Number(task.order) : 0;
}

function getPresenceInitials(name) {
  if (!name) return "?";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function BoardPage() {
  const location = useLocation();
  const { projectId } = useParams();
  const navigate = useNavigate();

  const { user } = useAuth();

  const activeWorkspace = useWorkspaceStore((state) => state.activeWorkspace);
  const hasLoaded = useWorkspaceStore((state) => state.hasLoaded);
  const isLoadingWorkspaces = useWorkspaceStore((state) => state.isLoading);
  const fetchWorkspaces = useWorkspaceStore((state) => state.fetchWorkspaces);

  const [project, setProject] = useState(null);
  const [board, setBoard] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [projectMembers, setProjectMembers] = useState([]);
  const [activeUsers, setActiveUsers] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isCreatingBoard, setIsCreatingBoard] = useState(false);
  const [isBoardMissing, setIsBoardMissing] = useState(false);

  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const [selectedColumn, setSelectedColumn] = useState(null);
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const [taskCreationError, setTaskCreationError] = useState("");

  const [selectedTask, setSelectedTask] = useState(null);
  const [commentEvent, setCommentEvent] = useState(null);
  const [isLoadingTaskDetails, setIsLoadingTaskDetails] = useState(false);
  const [taskDetailsError, setTaskDetailsError] = useState("");

  const [successMessage, setSuccessMessage] = useState("");

  // Drag-and-drop state.
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [isReordering, setIsReordering] = useState(false);
  const [dragError, setDragError] = useState("");

  useEffect(() => {
    if (!hasLoaded && !isLoadingWorkspaces) {
      fetchWorkspaces().catch(() => {});
    }
  }, [hasLoaded, isLoadingWorkspaces, fetchWorkspaces]);

  const loadBoardData = useCallback(async () => {
    if (!activeWorkspace?._id || !projectId || !hasLoaded) return;

    setIsLoading(true);
    setError("");
    setIsBoardMissing(false);
    setProject(null);
    setBoard(null);
    setTasks([]);
    setProjectMembers([]);
    setActiveUsers([]);
    setSelectedTask(null);
    setTaskDetailsError("");

    try {
      const projectResult = await projectService.getProjectById(
        activeWorkspace._id,
        projectId,
      );

      const loadedProject = projectResult?.project || projectResult;
      setProject(loadedProject);

      let loadedBoard;

      try {
        loadedBoard = await boardService.getBoard(
          activeWorkspace._id,
          projectId,
        );
      } catch (boardError) {
        if (boardError?.response?.status === 404) {
          setIsBoardMissing(true);
          return;
        }

        throw boardError;
      }

      setBoard(loadedBoard);

      const [taskResult, memberResult] = await Promise.all([
        taskService.getProjectTasks(activeWorkspace._id, projectId, {
          page: 1,
          limit: 100,
        }),
        projectService.getProjectMembers(activeWorkspace._id, projectId),
      ]);

      setTasks(
        Array.isArray(taskResult) ? taskResult : taskResult?.tasks || [],
      );

      setProjectMembers(
        Array.isArray(memberResult)
          ? memberResult
          : memberResult?.members || [],
      );
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsLoading(false);
    }
  }, [activeWorkspace, projectId, hasLoaded]);

  useEffect(() => {
    // This effect intentionally triggers asynchronous board data loading.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadBoardData();
  }, [loadBoardData, refreshKey]);

  // Apply incoming task events to the current board without reloading it.
  const handleSocketTaskEvent = useCallback((event, payload) => {
    const eventTask = payload?.task;

    if (event === "task:archived") {
      const archivedTaskId = getTaskId(eventTask);

      if (!archivedTaskId) return;

      setTasks((currentTasks) =>
        currentTasks.filter((task) => getTaskId(task) !== archivedTaskId),
      );

      setSelectedTask((currentTask) =>
        getTaskId(currentTask) === archivedTaskId ? null : currentTask,
      );

      return;
    }

    if (event === "task:reordered") {
      if (Array.isArray(eventTask)) {
        const reorderedById = new Map(
          eventTask
            .filter((task) => getTaskId(task))
            .map((task) => [getTaskId(task), task]),
        );

        setTasks((currentTasks) =>
          currentTasks.map((task) => {
            const updatedTask = reorderedById.get(getTaskId(task));

            return updatedTask ? { ...task, ...updatedTask } : task;
          }),
        );

        setSelectedTask((currentTask) => {
          if (!currentTask) return currentTask;

          const updatedTask = reorderedById.get(getTaskId(currentTask));

          return updatedTask ? { ...currentTask, ...updatedTask } : currentTask;
        });

        return;
      }

      const reorderedTasks = payload?.metadata?.reorderedTasks;

      if (Array.isArray(reorderedTasks)) {
        const orderById = new Map(
          reorderedTasks.map((item) => [String(item.taskId), item.order]),
        );

        setTasks((currentTasks) =>
          currentTasks.map((task) => {
            const taskId = getTaskId(task);

            return orderById.has(taskId)
              ? { ...task, order: orderById.get(taskId) }
              : task;
          }),
        );
      }

      return;
    }

    if (!eventTask || Array.isArray(eventTask) || !getTaskId(eventTask)) {
      return;
    }

    const updatedTaskId = getTaskId(eventTask);

    if (event === "task:moved") {
      const { previousColumnId, newColumnId, previousOrder, newOrder } =
        payload?.metadata || {};

      const oldColumnId = String(previousColumnId || "");
      const targetColumnId = String(newColumnId || "");

      const oldOrder = Number(previousOrder);
      const targetOrder = Number(newOrder);

      setTasks((currentTasks) =>
        currentTasks.map((task) => {
          if (getTaskId(task) === updatedTaskId) {
            return { ...task, ...eventTask };
          }

          const taskColumnId = getColumnId(task.column);
          const taskOrder = getTaskOrder(task);

          if (
            taskColumnId === oldColumnId &&
            Number.isFinite(oldOrder) &&
            taskOrder > oldOrder
          ) {
            return { ...task, order: taskOrder - 1 };
          }

          if (
            taskColumnId === targetColumnId &&
            Number.isFinite(targetOrder) &&
            taskOrder >= targetOrder
          ) {
            return { ...task, order: taskOrder + 1 };
          }

          return task;
        }),
      );
    } else {
      setTasks((currentTasks) => {
        const existingIndex = currentTasks.findIndex(
          (task) => getTaskId(task) === updatedTaskId,
        );

        if (existingIndex === -1) {
          if (event !== "task:created") return currentTasks;

          return [...currentTasks, eventTask];
        }

        return currentTasks.map((task) =>
          getTaskId(task) === updatedTaskId ? { ...task, ...eventTask } : task,
        );
      });
    }

    setSelectedTask((currentTask) => {
      if (getTaskId(currentTask) !== updatedTaskId) {
        return currentTask;
      }

      return { ...currentTask, ...eventTask };
    });
  }, []);

  // Maintain the active project members from snapshots and live events.
  const handleSocketPresenceEvent = useCallback((event, payload) => {
    if (event === "presence:snapshot") {
      const users = Array.isArray(payload) ? payload : [];

      setActiveUsers(users.filter((activeUser) => activeUser?.userId));

      return;
    }

    if (event === "presence:joined") {
      const joinedUser = payload?.user;

      if (!joinedUser?.userId) return;

      setActiveUsers((currentUsers) => {
        const alreadyPresent = currentUsers.some(
          (activeUser) =>
            String(activeUser.userId) === String(joinedUser.userId),
        );

        if (alreadyPresent) return currentUsers;

        return [...currentUsers, joinedUser];
      });

      return;
    }

    if (event === "presence:left") {
      if (!payload?.userId) return;

      setActiveUsers((currentUsers) =>
        currentUsers.filter(
          (activeUser) => String(activeUser.userId) !== String(payload.userId),
        ),
      );
    }
  }, []);

  // Forward real-time comment events to the currently open Task Details modal.
  const handleSocketCommentEvent = useCallback((event, payload) => {
    setCommentEvent({ event, payload });
  }, []);

  // Connect only after the project and its board have loaded.
  const { socketConnected, socketError } = useSocket({
    workspaceId: activeWorkspace?._id,
    projectId,
    enabled: Boolean(
      activeWorkspace?._id && project?._id && board?._id && !isLoading,
    ),
    onTaskEvent: handleSocketTaskEvent,
    onPresenceEvent: handleSocketPresenceEvent,
    onCommentEvent: handleSocketCommentEvent,
  });

  const currentUserId = String(getUserId(user));

  const isWorkspaceAdmin = ["owner", "admin"].includes(
    activeWorkspace?.membershipRole,
  );

  const isProjectManager =
    Boolean(currentUserId) && String(getManagerId(project)) === currentUserId;

  const currentProjectMembership = projectMembers.find(
    (member) => String(getMemberUserId(member)) === currentUserId,
  );

  const canCreateBoard = isWorkspaceAdmin || isProjectManager;

  const canCreateTask =
    isWorkspaceAdmin ||
    ["manager", "contributor"].includes(currentProjectMembership?.role);

  const handleCreateBoard = async () => {
    if (
      !activeWorkspace?._id ||
      !projectId ||
      !canCreateBoard ||
      isCreatingBoard
    ) {
      return;
    }

    setIsCreatingBoard(true);
    setError("");

    try {
      await boardService.createBoard(activeWorkspace._id, projectId, {});

      setRefreshKey((current) => current + 1);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsCreatingBoard(false);
    }
  };

  const handleOpenTaskForm = (column) => {
    if (!canCreateTask) return;

    setTaskCreationError("");
    setSelectedColumn(column);
  };

  const handleCloseTaskForm = () => {
    if (isCreatingTask) return;

    setSelectedColumn(null);
    setTaskCreationError("");
  };

  const handleCreateTask = async (taskData) => {
    if (
      !activeWorkspace?._id ||
      !projectId ||
      !selectedColumn ||
      !canCreateTask ||
      isCreatingTask
    ) {
      return;
    }

    setIsCreatingTask(true);
    setTaskCreationError("");

    try {
      await taskService.createTask(activeWorkspace._id, projectId, taskData);

      setSelectedColumn(null);
      setTaskCreationError("");
      setRefreshKey((current) => current + 1);
    } catch (requestError) {
      setTaskCreationError(getErrorMessage(requestError));
    } finally {
      setIsCreatingTask(false);
    }
  };

  const handleTaskDragStart = (event, task) => {
    if (!canCreateTask || isReordering) {
      event.preventDefault();
      return;
    }

    const taskId = getTaskId(task);

    if (!taskId) {
      event.preventDefault();
      return;
    }

    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", taskId);

    setDragError("");
    setDraggedTaskId(taskId);
  };

  const handleTaskDragEnd = () => {
    setDraggedTaskId(null);
  };

  const handleTaskDrop = useCallback(
    async (taskId, targetColumnId, targetIndex) => {
      if (
        !canCreateTask ||
        !activeWorkspace?._id ||
        !projectId ||
        isReordering
      ) {
        return;
      }

      const movingTaskId = String(taskId);
      const destinationColumnId = String(targetColumnId);

      const movingTask = tasks.find((task) => getTaskId(task) === movingTaskId);

      if (!movingTask) return;

      const sourceColumnId = getColumnId(movingTask.column);

      if (!sourceColumnId || !destinationColumnId) return;

      const sourceTasks = tasks
        .filter((task) => getColumnId(task.column) === sourceColumnId)
        .sort((first, second) => getTaskOrder(first) - getTaskOrder(second));

      const sourceIndex = sourceTasks.findIndex(
        (task) => getTaskId(task) === movingTaskId,
      );

      if (sourceIndex === -1) return;

      const previousTasks = tasks;

      setDragError("");
      setSuccessMessage("");
      setIsReordering(true);

      try {
        if (sourceColumnId === destinationColumnId) {
          const remainingTasks = sourceTasks.filter(
            (task) => getTaskId(task) !== movingTaskId,
          );

          let insertionIndex = Number(targetIndex);

          if (!Number.isFinite(insertionIndex)) {
            insertionIndex = remainingTasks.length;
          }

          if (sourceIndex < insertionIndex) {
            insertionIndex -= 1;
          }

          insertionIndex = Math.max(
            0,
            Math.min(insertionIndex, remainingTasks.length),
          );

          if (insertionIndex === sourceIndex) {
            return;
          }

          const reorderedTasks = [...remainingTasks];
          reorderedTasks.splice(insertionIndex, 0, movingTask);

          const orderById = new Map(
            reorderedTasks.map((task, index) => [getTaskId(task), index]),
          );

          setTasks((currentTasks) =>
            currentTasks.map((task) => {
              const nextOrder = orderById.get(getTaskId(task));

              return nextOrder === undefined
                ? task
                : { ...task, order: nextOrder };
            }),
          );

          await taskService.reorderTasks(
            activeWorkspace._id,
            projectId,
            destinationColumnId,
            reorderedTasks.map((task, index) => ({
              taskId: getTaskId(task),
              order: index,
            })),
          );

          setSuccessMessage("Task order updated.");
        } else {
          const destinationTasks = tasks
            .filter((task) => getColumnId(task.column) === destinationColumnId)
            .sort(
              (first, second) => getTaskOrder(first) - getTaskOrder(second),
            );

          const insertionIndex = Math.max(
            0,
            Math.min(
              Number.isFinite(Number(targetIndex))
                ? Number(targetIndex)
                : destinationTasks.length,
              destinationTasks.length,
            ),
          );

          const result = await taskService.moveTask(
            activeWorkspace._id,
            projectId,
            movingTaskId,
            {
              columnId: destinationColumnId,
              order: insertionIndex,
            },
          );

          const updatedTask = result?.task || result;

          if (updatedTask?._id) {
            setTasks((currentTasks) =>
              currentTasks.map((task) =>
                getTaskId(task) === movingTaskId
                  ? { ...task, ...updatedTask }
                  : task,
              ),
            );

            setSelectedTask((currentTask) =>
              getTaskId(currentTask) === movingTaskId
                ? { ...currentTask, ...updatedTask }
                : currentTask,
            );
          }

          const taskResult = await taskService.getProjectTasks(
            activeWorkspace._id,
            projectId,
            {
              page: 1,
              limit: 100,
            },
          );

          setTasks(
            Array.isArray(taskResult) ? taskResult : taskResult?.tasks || [],
          );

          setSuccessMessage("Task moved successfully.");
        }
      } catch (requestError) {
        setTasks(previousTasks);
        setDragError(getErrorMessage(requestError));
      } finally {
        setIsReordering(false);
        setDraggedTaskId(null);
      }
    },
    [activeWorkspace, projectId, tasks, canCreateTask, isReordering],
  );

  const handleOpenTaskDetails = async (task) => {
    if (!activeWorkspace?._id || !projectId || !task?._id) return;

    setSelectedTask(null);
    setCommentEvent(null);
    setTaskDetailsError("");
    setIsLoadingTaskDetails(true);

    try {
      const result = await taskService.getTaskById(
        activeWorkspace._id,
        projectId,
        task._id,
      );

      setSelectedTask(result?.task || result);
    } catch (requestError) {
      setTaskDetailsError(getErrorMessage(requestError));
    } finally {
      setIsLoadingTaskDetails(false);
    }
  };

  useEffect(() => {
    const taskId = location.state?.openTaskId;

    if (!taskId || isLoading || !project || !board || !activeWorkspace?._id) {
      return;
    }

    handleOpenTaskDetails({ _id: taskId });

    navigate(location.pathname, {
      replace: true,
      state: {},
    });
  }, [
    location.state,
    location.pathname,
    isLoading,
    project,
    board,
    activeWorkspace?._id,
    navigate,
  ]);

  const handleTaskUpdated = useCallback(
    async (updatedTask) => {
      const taskData = updatedTask?.task || updatedTask;

      if (!taskData?._id || !activeWorkspace?._id || !projectId) {
        return;
      }

      setSelectedTask(taskData);

      setTasks((currentTasks) =>
        currentTasks.map((item) =>
          String(item._id) === String(taskData._id)
            ? { ...item, ...taskData }
            : item,
        ),
      );

      try {
        const taskResult = await taskService.getProjectTasks(
          activeWorkspace._id,
          projectId,
          {
            page: 1,
            limit: 100,
          },
        );

        setTasks(
          Array.isArray(taskResult) ? taskResult : taskResult?.tasks || [],
        );

        const detailResult = await taskService.getTaskById(
          activeWorkspace._id,
          projectId,
          taskData._id,
        );

        setSelectedTask(detailResult?.task || detailResult);
      } catch (requestError) {
        setSelectedTask(taskData);
        console.error("Unable to refresh updated task:", requestError);
      }
    },
    [activeWorkspace, projectId],
  );

  const handleTaskDeleted = useCallback(async (taskId) => {
    if (!taskId) return;

    setTasks((currentTasks) =>
      currentTasks.filter((item) => String(item._id) !== String(taskId)),
    );

    setSelectedTask(null);
    setTaskDetailsError("");
    setSuccessMessage("Task deleted successfully.");

    setRefreshKey((current) => current + 1);
  }, []);

  const handleCloseTaskDetails = () => {
    if (isLoadingTaskDetails) return;

    setSelectedTask(null);
    setCommentEvent(null);
    setTaskDetailsError("");
  };

  if (!hasLoaded || isLoadingWorkspaces || isLoading) {
    return <Loader label="Loading project board..." />;
  }

  if (!activeWorkspace) {
    return (
      <Card padding="lg">
        <p className="text-sm text-muted-foreground">
          No active workspace is available.
        </p>

        <Button className="mt-4" onClick={() => navigate("/workspaces")}>
          Explore workspaces
        </Button>
      </Card>
    );
  }

  if (error || !project) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => navigate("/projects")}>
          <ArrowLeft size={16} />
          Back to projects
        </Button>

        <Card padding="lg">
          <div className="flex flex-col items-center text-center">
            <AlertCircle size={28} className="text-danger" />

            <h2 className="mt-3 font-semibold text-foreground">
              Unable to load project board
            </h2>

            <p className="mt-2 text-sm text-muted-foreground">
              {error || "The requested project could not be found."}
            </p>

            <Button
              className="mt-4"
              variant="secondary"
              onClick={() => setRefreshKey((current) => current + 1)}
            >
              <RefreshCw size={15} />
              Try again
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (isBoardMissing) {
    return (
      <div className="space-y-5">
        <Button
          variant="ghost"
          onClick={() => navigate(`/projects/${projectId}`)}
        >
          <ArrowLeft size={16} />
          Back to project
        </Button>

        <Card padding="lg">
          <div className="mx-auto flex max-w-lg flex-col items-center py-8 text-center">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <LayoutDashboard size={30} />
            </div>

            <h1 className="mt-5 text-xl font-bold text-foreground">
              Your project board is not initialized
            </h1>

            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Create a board for {project.name} to organize tasks into columns
              and start managing your team's work.
            </p>

            {canCreateBoard ? (
              <Button
                className="mt-6"
                onClick={handleCreateBoard}
                disabled={isCreatingBoard}
              >
                <Plus size={16} />
                {isCreatingBoard
                  ? "Creating board..."
                  : "Initialize project board"}
              </Button>
            ) : (
              <p className="mt-5 rounded-xl bg-muted px-4 py-3 text-xs text-muted-foreground">
                Ask the project manager or a workspace administrator to
                initialize this board.
              </p>
            )}

            {error && (
              <p className="mt-4 text-sm text-danger" role="alert">
                {error}
              </p>
            )}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(`/projects/${projectId}`)}
          >
            <ArrowLeft size={15} />
            Back to project
          </Button>

          <div className="mt-3 flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FolderKanban size={22} />
            </div>

            <div className="min-w-0">
              <p className="text-xs font-medium text-primary">{project.name}</p>

              <h1 className="truncate text-2xl font-bold tracking-tight text-foreground">
                {board?.name || "Project Board"}
              </h1>

              <p className="mt-1 text-sm text-muted-foreground">
                Organize and track your project tasks.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className="flex items-center gap-1.5 text-xs text-muted-foreground"
            title={
              socketError
                ? socketError
                : socketConnected
                  ? "Live updates connected"
                  : "Connecting to live updates"
            }
            role="status"
          >
            {socketConnected ? (
              <>
                <Wifi size={15} className="text-success" />
                <span>Live</span>
              </>
            ) : (
              <>
                <WifiOff size={15} />
                <span>{socketError ? "Offline" : "Connecting..."}</span>
              </>
            )}
          </div>

          {/* Active project members */}
          {socketConnected && (
            <div
              className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5"
              title={`${activeUsers.length} active project ${
                activeUsers.length === 1 ? "member" : "members"
              }`}
            >
              <Users size={15} className="shrink-0 text-muted-foreground" />

              <div className="flex items-center -space-x-2">
                {activeUsers.slice(0, 5).map((activeUser) => (
                  <div
                    key={activeUser.userId}
                    className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-card bg-primary/10 text-[10px] font-semibold text-primary"
                    title={`${activeUser.name || "Project member"} — Online`}
                    aria-label={`${activeUser.name || "Project member"} is online`}
                  >
                    {activeUser.avatar ? (
                      <img
                        src={activeUser.avatar}
                        alt=""
                        className="size-full object-cover"
                      />
                    ) : (
                      getPresenceInitials(activeUser.name)
                    )}
                  </div>
                ))}
              </div>

              <span className="whitespace-nowrap text-xs font-medium text-muted-foreground">
                {activeUsers.length} online
              </span>

              {activeUsers.length > 5 && (
                <span className="text-xs text-muted-foreground">
                  +{activeUsers.length - 5}
                </span>
              )}
            </div>
          )}

          <Button
            variant="secondary"
            size="sm"
            onClick={() => setRefreshKey((current) => current + 1)}
          >
            <RefreshCw size={15} />
            Refresh board
          </Button>
        </div>
      </div>

      {socketError && (
        <p className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-muted-foreground">
          Live updates are unavailable: {socketError} The board can still be
          used normally and refreshed manually.
        </p>
      )}

      {board?.description && (
        <p className="text-sm text-muted-foreground">{board.description}</p>
      )}

      {successMessage && (
        <div
          role="status"
          className="rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm font-medium text-success"
        >
          {successMessage}
        </div>
      )}

      {dragError && (
        <div
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {dragError}
        </div>
      )}

      {isReordering && (
        <p className="text-xs text-muted-foreground" role="status">
          Saving task position...
        </p>
      )}

      <Board
        board={board}
        tasks={tasks}
        onAddTask={canCreateTask ? handleOpenTaskForm : undefined}
        onTaskClick={handleOpenTaskDetails}
        canDragTasks={canCreateTask && !isReordering}
        draggedTaskId={draggedTaskId}
        onTaskDragStart={handleTaskDragStart}
        onTaskDragEnd={handleTaskDragEnd}
        onTaskDrop={handleTaskDrop}
      />

      <Modal
        isOpen={Boolean(selectedColumn)}
        onClose={handleCloseTaskForm}
        title="Create a task"
        description={
          selectedColumn
            ? `Add a new task to ${selectedColumn.name}.`
            : "Add a new task to your project."
        }
        size="lg"
        closeOnOverlay={!isCreatingTask}
      >
        {selectedColumn && (
          <TaskForm
            column={selectedColumn}
            members={projectMembers}
            isSubmitting={isCreatingTask}
            error={taskCreationError}
            onSubmit={handleCreateTask}
            onCancel={handleCloseTaskForm}
          />
        )}
      </Modal>

      <Modal
        isOpen={
          isLoadingTaskDetails ||
          Boolean(selectedTask) ||
          Boolean(taskDetailsError)
        }
        onClose={handleCloseTaskDetails}
        title="Task details"
        description="View task information, comments and project activity."
        size="xl"
        closeOnOverlay={!isLoadingTaskDetails}
      >
        {isLoadingTaskDetails ? (
          <Loader label="Loading task details..." />
        ) : taskDetailsError ? (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <AlertCircle size={30} className="text-danger" />

            <p className="text-sm text-muted-foreground">{taskDetailsError}</p>

            <Button variant="secondary" onClick={handleCloseTaskDetails}>
              Close
            </Button>
          </div>
        ) : selectedTask ? (
          <TaskDetails
            task={selectedTask}
            workspaceId={activeWorkspace._id}
            projectId={projectId}
            columns={board?.columns || []}
            canEditTask={canCreateTask}
            onTaskUpdated={handleTaskUpdated}
            onTaskDeleted={handleTaskDeleted}
            members={projectMembers}
            commentEvent={commentEvent}
          />
        ) : null}
      </Modal>
    </div>
  );
}

export default BoardPage;
