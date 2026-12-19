import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  RefreshCw,
  FolderKanban,
  CalendarDays,
  Users,
  Lock,
  Globe,
  Clock3,
  CircleCheck,
  Archive,
  Activity,
  UserRound,
  AlertCircle,
  AlertTriangle,
  LayoutDashboard,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import useWorkspaceStore from "../../stores/workspaceStore";
import projectService from "../../services/projectService";
import activityService from "../../services/activityService";

import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Loader from "../../components/common/Loader";
import Modal from "../../components/common/Modal";
import ProjectMembers from "../../components/project/ProjectMembers";

function formatDate(date) {
  if (!date) return "Not set";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "Not available";

  return parsedDate.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getStatusIcon(status) {
  switch (status) {
    case "active":
      return Clock3;
    case "completed":
      return CircleCheck;
    case "archived":
      return Archive;
    default:
      return FolderKanban;
  }
}

function getStatusClasses(status) {
  switch (status) {
    case "active":
      return "bg-success/10 text-success";
    case "completed":
      return "bg-primary/10 text-primary";
    case "archived":
      return "bg-muted text-muted-foreground";
    default:
      return "bg-muted text-muted-foreground";
  }
}

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    "Unable to complete the requested operation."
  );
}

function DetailItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon size={18} />
      </div>

      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-1 break-words text-sm font-medium capitalize text-foreground">
          {value || "Not available"}
        </p>
      </div>
    </div>
  );
}

function ActivityItem({ activity }) {
  const actorName =
    activity.actor?.name || activity.actor?.email || "A team member";

  return (
    <div className="flex gap-3">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Activity size={16} />
      </div>

      <div className="min-w-0 flex-1 border-b border-border pb-4">
        <p className="text-sm leading-6 text-foreground">
          <span className="font-semibold">{actorName}</span>{" "}
          {activity.description || activity.action || "performed an activity"}
        </p>

        <p className="mt-1 text-xs text-muted-foreground">
          {formatDate(activity.createdAt)}
          {activity.createdAt &&
            ` · ${new Date(activity.createdAt).toLocaleTimeString([], {
              hour: "numeric",
              minute: "2-digit",
            })}`}
        </p>
      </div>
    </div>
  );
}

function ProjectDetailsPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();

  const activeWorkspace = useWorkspaceStore((state) => state.activeWorkspace);
  const hasLoaded = useWorkspaceStore((state) => state.hasLoaded);
  const isLoadingWorkspaces = useWorkspaceStore((state) => state.isLoading);
  const fetchWorkspaces = useWorkspaceStore((state) => state.fetchWorkspaces);

  const [project, setProject] = useState(null);
  const [activities, setActivities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isActivityLoading, setIsActivityLoading] = useState(true);
  const [error, setError] = useState("");
  const [activityError, setActivityError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [archiveError, setArchiveError] = useState("");

  useEffect(() => {
    if (!hasLoaded && !isLoadingWorkspaces) {
      fetchWorkspaces().catch(() => {});
    }
  }, [hasLoaded, isLoadingWorkspaces, fetchWorkspaces]);

  const loadProject = useCallback(async () => {
    if (!activeWorkspace?._id || !projectId) return;

    setIsLoading(true);
    setError("");

    try {
      const result = await projectService.getProjectById(
        activeWorkspace._id,
        projectId,
      );

      setProject(result?.project || result);
    } catch (requestError) {
      setProject(null);
      setError(getErrorMessage(requestError));
    } finally {
      setIsLoading(false);
    }
  }, [activeWorkspace?._id, projectId]);

  const loadActivity = useCallback(async () => {
    if (!activeWorkspace?._id || !projectId) return;

    setIsActivityLoading(true);
    setActivityError("");

    try {
      const result = await activityService.getProjectActivity(
        activeWorkspace._id,
        projectId,
        { page: 1, limit: 8, sort: "newest" },
      );

      setActivities(Array.isArray(result) ? result : result?.activities || []);
    } catch (requestError) {
      setActivities([]);
      setActivityError(getErrorMessage(requestError));
    } finally {
      setIsActivityLoading(false);
    }
  }, [activeWorkspace?._id, projectId]);

  useEffect(() => {
    if (!hasLoaded || !activeWorkspace?._id) return;

    loadProject();
    loadActivity();
  }, [hasLoaded, activeWorkspace?._id, loadProject, loadActivity, refreshKey]);

  const handleArchiveProject = async () => {
    if (!activeWorkspace?._id || !projectId || isArchiving) return;

    setIsArchiving(true);
    setArchiveError("");

    try {
      await projectService.archiveProject(activeWorkspace._id, projectId);

      setIsArchiveModalOpen(false);
      navigate("/projects", { replace: true });
    } catch (requestError) {
      setArchiveError(getErrorMessage(requestError));
    } finally {
      setIsArchiving(false);
    }
  };

  const handleCloseArchiveModal = () => {
    if (isArchiving) return;

    setIsArchiveModalOpen(false);
    setArchiveError("");
  };

  if (!hasLoaded || isLoadingWorkspaces || isLoading) {
    return <Loader label="Loading project details..." />;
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
              Unable to load project
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {error || "This project could not be found."}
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

  const StatusIcon = getStatusIcon(project.status);

  return (
    <div className="space-y-6">
      <div>
        <Button
          type="button"
          variant="ghost"
          onClick={() => navigate("/projects")}
        >
          <ArrowLeft size={16} />
          Back to projects
        </Button>
      </div>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FolderKanban size={24} />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-medium text-primary">
                {activeWorkspace.name}
              </p>

              <h1 className="mt-1 break-words text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {project.name}
              </h1>

              <p className="mt-2 text-sm text-muted-foreground">
                Project overview and activity
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${getStatusClasses(project.status)}`}
            >
              <StatusIcon size={14} />
              {project.status || "Unknown"}
            </span>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => setRefreshKey((current) => current + 1)}
            >
              <RefreshCw size={15} />
              Refresh
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate(`/projects/${projectId}/board`)}
            >
              <LayoutDashboard size={15} />
              Open project board
            </Button>

            {project.status !== "archived" && (
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  setArchiveError("");
                  setIsArchiveModalOpen(true);
                }}
              >
                <Archive size={15} />
                Archive project
              </Button>
            )}
          </div>
        </div>

        <div className="mt-6 border-t border-border pt-5">
          <h2 className="text-sm font-semibold text-foreground">Description</h2>

          <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
            {project.description || "No description provided for this project."}
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card padding="md">
          <DetailItem
            icon={Users}
            label="Project manager"
            value={project.manager?.name || "Not assigned"}
          />
        </Card>

        <Card padding="md">
          <DetailItem
            icon={project.visibility === "workspace" ? Globe : Lock}
            label="Visibility"
            value={project.visibility}
          />
        </Card>

        <Card padding="md">
          <DetailItem
            icon={CalendarDays}
            label="Start date"
            value={formatDate(project.startDate)}
          />
        </Card>

        <Card padding="md">
          <DetailItem
            icon={CalendarDays}
            label="Due date"
            value={formatDate(project.dueDate)}
          />
        </Card>
      </section>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <ProjectMembers
            workspaceId={activeWorkspace._id}
            projectId={projectId}
            project={project}
            workspaceRole={activeWorkspace.membershipRole}
          />

          <Card padding="lg">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  Project information
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Important project details.
                </p>
              </div>

              <FolderKanban size={20} className="text-muted-foreground" />
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
              <DetailItem
                icon={Clock3}
                label="Current status"
                value={project.status}
              />

              <DetailItem
                icon={UserRound}
                label="Manager"
                value={project.manager?.name || "Not assigned"}
              />

              <DetailItem
                icon={CalendarDays}
                label="Created on"
                value={formatDate(project.createdAt)}
              />

              <DetailItem
                icon={CalendarDays}
                label="Last updated"
                value={formatDate(project.updatedAt)}
              />
            </div>
          </Card>
        </div>

        <div>
          <Card padding="lg">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                Recent activity
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Latest updates in this project.
              </p>
            </div>

            <div className="mt-6 space-y-4">
              {isActivityLoading ? (
                <Loader label="Loading activity..." />
              ) : activityError ? (
                <p className="text-sm text-danger">{activityError}</p>
              ) : activities.length === 0 ? (
                <div className="py-5 text-center">
                  <Activity
                    size={25}
                    className="mx-auto text-muted-foreground"
                  />
                  <p className="mt-3 text-sm font-medium text-foreground">
                    No activity yet
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Project updates will appear here.
                  </p>
                </div>
              ) : (
                activities.map((activity) => (
                  <ActivityItem key={activity._id} activity={activity} />
                ))
              )}
            </div>

            {activityError && (
              <Button
                variant="ghost"
                size="sm"
                className="mt-3"
                onClick={loadActivity}
              >
                <RefreshCw size={14} />
                Retry activity
              </Button>
            )}
          </Card>
        </div>
      </section>

      <Modal
        isOpen={isArchiveModalOpen}
        onClose={handleCloseArchiveModal}
        title="Archive project"
        description="Confirm that you want to archive this project."
        size="sm"
        closeOnOverlay={!isArchiving}
        showCloseButton={!isArchiving}
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-warning/20 bg-warning/5 p-4">
            <AlertTriangle size={20} className="mt-0.5 shrink-0 text-warning" />

            <div>
              <p className="text-sm font-semibold text-foreground">
                Archive {project.name}?
              </p>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                This project will be marked as archived. You can still find it
                through the Archived projects filter.
              </p>
            </div>
          </div>

          {archiveError && (
            <p className="text-sm text-danger" role="alert">
              {archiveError}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              onClick={handleCloseArchiveModal}
              disabled={isArchiving}
            >
              Cancel
            </Button>

            <Button
              type="button"
              variant="danger"
              onClick={handleArchiveProject}
              disabled={isArchiving}
            >
              <Archive size={15} />
              {isArchiving ? "Archiving..." : "Confirm archive"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default ProjectDetailsPage;
