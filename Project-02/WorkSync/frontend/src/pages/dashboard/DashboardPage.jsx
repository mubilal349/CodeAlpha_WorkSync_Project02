import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FolderKanban,
  RefreshCw,
  Users,
} from "lucide-react";

import useAuth from "../../hooks/useAuth";
import useWorkspaceStore from "../../stores/workspaceStore";

import projectService from "../../services/projectService";
import workspaceService from "../../services/workspaceService";
import activityService from "../../services/activityService";

import Card from "../../components/common/Card";
import Button from "../../components/common/Button";
import EmptyState from "../../components/common/EmptyState";
import Loader from "../../components/common/Loader";

function getGreeting() {
  const hour = new Date().getHours();

  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function formatDate(date) {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getRelativeDate(date) {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  const difference = Date.now() - parsedDate.getTime();
  const minutes = Math.floor(difference / 60000);
  const hours = Math.floor(difference / 3600000);
  const days = Math.floor(difference / 86400000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;

  return formatDate(date);
}

function getErrorMessage(error, fallback) {
  return error?.response?.data?.message || error?.message || fallback;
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

function StatCard({ title, value, description, icon: Icon }) {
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

function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const activeWorkspace = useWorkspaceStore((state) => state.activeWorkspace);
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const hasLoadedWorkspaces = useWorkspaceStore((state) => state.hasLoaded);
  const isLoadingWorkspaces = useWorkspaceStore((state) => state.isLoading);
  const workspaceStoreError = useWorkspaceStore((state) => state.error);
  const fetchWorkspaces = useWorkspaceStore((state) => state.fetchWorkspaces);

  const [projects, setProjects] = useState([]);
  const [members, setMembers] = useState([]);
  const [activities, setActivities] = useState([]);

  const [isLoadingData, setIsLoadingData] = useState(false);
  const [sectionErrors, setSectionErrors] = useState({});
  const [refreshKey, setRefreshKey] = useState(0);

  const firstName =
    user?.name?.trim()?.split(/\s+/)[0] ||
    user?.fullName?.trim()?.split(/\s+/)[0] ||
    user?.email?.split("@")[0] ||
    "there";

  const membershipRole = activeWorkspace?.membershipRole || "member";

  // Load the user's workspaces when the store has not loaded them yet.
  useEffect(() => {
    if (!hasLoadedWorkspaces && !isLoadingWorkspaces) {
      fetchWorkspaces();
    }
  }, [hasLoadedWorkspaces, isLoadingWorkspaces, fetchWorkspaces]);

  // Load dashboard data independently so one failed request
  // does not prevent the other dashboard sections from rendering.
  useEffect(() => {
    let isMounted = true;

    const loadDashboardData = async () => {
      if (!activeWorkspace?._id) {
        setProjects([]);
        setMembers([]);
        setActivities([]);
        setSectionErrors({});
        setIsLoadingData(false);
        return;
      }

      setIsLoadingData(true);
      setSectionErrors({});

      const results = await Promise.allSettled([
        projectService.getWorkspaceProjects(activeWorkspace._id),
        workspaceService.getWorkspaceMembers(activeWorkspace._id),
        activityService.getWorkspaceActivity(activeWorkspace._id, {
          page: 1,
          limit: 8,
          sort: "newest",
        }),
      ]);

      if (!isMounted) return;

      const [projectsResult, membersResult, activityResult] = results;
      const errors = {};

      if (projectsResult.status === "fulfilled") {
        const result = projectsResult.value;

        setProjects(Array.isArray(result) ? result : result?.projects || []);
      } else {
        setProjects([]);
        errors.projects = getErrorMessage(
          projectsResult.reason,
          "Unable to load projects.",
        );
      }

      if (membersResult.status === "fulfilled") {
        const result = membersResult.value;

        setMembers(Array.isArray(result) ? result : result?.members || []);
      } else {
        setMembers([]);
        errors.members = getErrorMessage(
          membersResult.reason,
          "Unable to load workspace members.",
        );
      }

      if (activityResult.status === "fulfilled") {
        const result = activityResult.value;

        setActivities(
          Array.isArray(result) ? result : result?.activities || [],
        );
      } else {
        setActivities([]);
        errors.activities = getErrorMessage(
          activityResult.reason,
          "Unable to load recent activity.",
        );
      }

      setSectionErrors(errors);
      setIsLoadingData(false);
    };

    loadDashboardData();

    return () => {
      isMounted = false;
    };
  }, [activeWorkspace?._id, refreshKey]);

  const handleRetry = useCallback(async () => {
    if (!hasLoadedWorkspaces || workspaceStoreError) {
      await fetchWorkspaces({ force: true });
    }

    setRefreshKey((current) => current + 1);
  }, [fetchWorkspaces, hasLoadedWorkspaces, workspaceStoreError]);

  const totalProjects = projects.length;
  const activeProjects = projects.filter(
    (project) => project.status === "active",
  ).length;
  const completedProjects = projects.filter(
    (project) => project.status === "completed",
  ).length;

  if (!hasLoadedWorkspaces && isLoadingWorkspaces) {
    return <Loader label="Preparing your dashboard..." />;
  }

  if (!activeWorkspace && workspaces.length === 0) {
    return (
      <div className="space-y-6">
        <section>
          <p className="text-sm font-medium text-primary">
            {getGreeting()}, {firstName}
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Welcome to WorkSync
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Your team's workspace starts here.
          </p>
        </section>

        {workspaceStoreError ? (
          <Card padding="lg">
            <div className="flex flex-col items-center text-center">
              <p className="text-sm text-danger">{workspaceStoreError}</p>

              <Button
                className="mt-4"
                variant="secondary"
                onClick={handleRetry}
              >
                <RefreshCw size={16} />
                Try again
              </Button>
            </div>
          </Card>
        ) : (
          <EmptyState
            icon={Building2}
            title="Create your first workspace"
            description="Workspaces bring your projects and team members together. Create one to get started with WorkSync."
            actionLabel="Explore workspaces"
            onAction={() => navigate("/workspaces")}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Dashboard heading */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-medium text-primary">
            {getGreeting()}, {firstName}
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Dashboard
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Here's what's happening in your workspace.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={handleRetry}
          disabled={isLoadingData || isLoadingWorkspaces}
          className="w-fit"
        >
          <RefreshCw
            size={16}
            className={isLoadingData ? "animate-spin" : ""}
          />
          Refresh
        </Button>
      </section>

      {/* Active workspace */}
      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Building2 size={23} />
          </div>

          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Active workspace
            </p>

            <h2 className="mt-1 truncate text-lg font-semibold text-foreground">
              {activeWorkspace?.name || "Your workspace"}
            </h2>

            <p className="mt-1 text-xs capitalize text-muted-foreground">
              Your role: {membershipRole}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => navigate("/workspaces")}
          >
            Switch workspace
          </Button>

          {activeWorkspace?._id && (
            <Button
              type="button"
              size="sm"
              onClick={() => navigate(`/workspaces/${activeWorkspace._id}`)}
            >
              View workspace
              <ArrowRight size={15} />
            </Button>
          )}
        </div>
      </section>

      {/* Workspace statistics */}
      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Workspace overview
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              A snapshot of your accessible workspace resources.
            </p>
          </div>

          {isLoadingData && (
            <span className="text-xs text-muted-foreground">Updating...</span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total projects"
            value={isLoadingData ? "—" : totalProjects}
            description="Projects you can access"
            icon={FolderKanban}
          />

          <StatCard
            title="Active projects"
            value={isLoadingData ? "—" : activeProjects}
            description="Currently in progress"
            icon={Activity}
          />

          <StatCard
            title="Completed projects"
            value={isLoadingData ? "—" : completedProjects}
            description="Successfully completed"
            icon={CheckCircle2}
          />

          <StatCard
            title="Team members"
            value={isLoadingData ? "—" : members.length}
            description="Active workspace members"
            icon={Users}
          />
        </div>

        {Object.keys(sectionErrors).length > 0 && (
          <div className="mt-3 rounded-xl border border-danger/20 bg-danger/5 p-3">
            <p className="text-sm font-medium text-danger">
              Some dashboard information could not be loaded.
            </p>

            <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
              {Object.entries(sectionErrors).map(([section, message]) => (
                <li key={section}>
                  <span className="font-medium capitalize">{section}:</span>{" "}
                  {message}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Recent projects */}
      <Card
        title="Recent projects"
        description="The latest projects available in your active workspace."
        action={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate("/projects")}
          >
            View all
            <ArrowRight size={15} />
          </Button>
        }
      >
        {isLoadingData ? (
          <Loader label="Loading projects..." />
        ) : sectionErrors.projects ? (
          <div className="py-5 text-center">
            <p className="text-sm text-danger">{sectionErrors.projects}</p>
            <Button
              variant="secondary"
              size="sm"
              className="mt-3"
              onClick={handleRetry}
            >
              <RefreshCw size={15} />
              Try again
            </Button>
          </div>
        ) : projects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No projects yet"
            description="Projects created in this workspace will appear here."
            actionLabel="View workspace"
            onAction={() => navigate(`/workspaces/${activeWorkspace._id}`)}
          />
        ) : (
          <div className="divide-y divide-border">
            {projects.slice(0, 5).map((project) => (
              <article
                key={project._id}
                className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <FolderKanban size={18} />
                  </div>

                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-foreground">
                      {project.name || "Untitled project"}
                    </h3>

                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
                      {project.description || "No description provided."}
                    </p>

                    <p className="mt-2 text-xs text-muted-foreground">
                      Manager: {project.manager?.name || "Not assigned"}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${getStatusClasses(project.status)}`}
                  >
                    {project.status || "Unknown"}
                  </span>

                  {project.dueDate && (
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <CalendarDays size={13} />
                      {formatDate(project.dueDate)}
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </Card>

      {/* Recent activity */}
      <Card
        title="Recent activity"
        description="The latest updates from your workspace."
        action={
          <div className="flex items-center gap-2 rounded-lg bg-muted px-3 py-2 text-xs font-medium text-muted-foreground">
            <Clock3 size={14} />
            Latest updates
          </div>
        }
      >
        {isLoadingData ? (
          <Loader label="Loading recent activity..." />
        ) : sectionErrors.activities ? (
          <div className="py-5 text-center">
            <p className="text-sm text-danger">{sectionErrors.activities}</p>
            <Button
              variant="secondary"
              size="sm"
              className="mt-3"
              onClick={handleRetry}
            >
              <RefreshCw size={15} />
              Try again
            </Button>
          </div>
        ) : activities.length === 0 ? (
          <EmptyState
            icon={Activity}
            title="No recent activity"
            description="Workspace updates and team actions will appear here as your team works."
          />
        ) : (
          <div className="divide-y divide-border">
            {activities.map((activity) => (
              <div
                key={activity._id || activity.id}
                className="flex items-start gap-3 py-4 first:pt-0 last:pb-0"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Activity size={16} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-6 text-foreground">
                    <span className="font-semibold">
                      {activity.actor?.name || "A team member"}
                    </span>{" "}
                    {activity.description || "updated the workspace."}
                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">
                    {getRelativeDate(activity.createdAt)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export default DashboardPage;
