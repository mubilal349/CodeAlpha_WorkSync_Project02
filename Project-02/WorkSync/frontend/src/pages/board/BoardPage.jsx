import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  LayoutDashboard,
  RefreshCw,
  Plus,
  AlertCircle,
  FolderKanban,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import useWorkspaceStore from "../../stores/workspaceStore";
import useAuth from "../../hooks/useAuth";

import projectService from "../../services/projectService";
import boardService from "../../services/boardService";
import taskService from "../../services/taskService";

import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Loader from "../../components/common/Loader";
import Board from "../../components/board/Board";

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

function BoardPage() {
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

  const [isLoading, setIsLoading] = useState(true);
  const [isCreatingBoard, setIsCreatingBoard] = useState(false);
  const [isBoardMissing, setIsBoardMissing] = useState(false);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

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

      const taskResult = await taskService.getProjectTasks(
        activeWorkspace._id,
        projectId,
        { page: 1, limit: 100 },
      );

      setTasks(
        Array.isArray(taskResult) ? taskResult : taskResult?.tasks || [],
      );
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsLoading(false);
    }
  }, [activeWorkspace?._id, projectId, hasLoaded]);

  useEffect(() => {
    loadBoardData();
  }, [loadBoardData, refreshKey]);

  const currentUserId = getUserId(user);
  const isWorkspaceAdmin = ["owner", "admin"].includes(
    activeWorkspace?.membershipRole,
  );

  const isProjectManager =
    Boolean(currentUserId) &&
    String(getManagerId(project)) === String(currentUserId);

  const canCreateBoard = isWorkspaceAdmin || isProjectManager;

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

        <Button
          variant="secondary"
          size="sm"
          onClick={() => setRefreshKey((current) => current + 1)}
        >
          <RefreshCw size={15} />
          Refresh board
        </Button>
      </div>

      {board?.description && (
        <p className="text-sm text-muted-foreground">{board.description}</p>
      )}

      <Board board={board} tasks={tasks} />
    </div>
  );
}

export default BoardPage;
