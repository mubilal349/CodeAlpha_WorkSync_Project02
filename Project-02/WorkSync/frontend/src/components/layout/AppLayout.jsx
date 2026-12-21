import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";

import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import WorkspaceSwitcher from "./WorkspaceSwitcher";

import useWorkspaceStore from "../../stores/workspaceStore";
import useNotifications from "../../hooks/useNotifications";

function getNotificationDestination(notification) {
  const link = notification?.link || "";

  const workspaceId =
    notification?.workspace?._id ||
    notification?.workspace ||
    link.match(/\/workspaces\/([a-f\d]{24})/i)?.[1];

  const projectId =
    notification?.project?._id ||
    notification?.project ||
    link.match(/\/projects\/([a-f\d]{24})/i)?.[1];

  const taskId =
    notification?.task?._id ||
    notification?.task ||
    link.match(/\/tasks\/([a-f\d]{24})/i)?.[1];

  return {
    workspaceId:
      typeof workspaceId === "object" ? workspaceId?._id : workspaceId,
    projectId: typeof projectId === "object" ? projectId?._id : projectId,
    taskId: typeof taskId === "object" ? taskId?._id : taskId,
  };
}

function AppLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();

  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const activeWorkspace = useWorkspaceStore((state) => state.activeWorkspace);
  const isLoading = useWorkspaceStore((state) => state.isLoading);
  const error = useWorkspaceStore((state) => state.error);

  const fetchWorkspaces = useWorkspaceStore((state) => state.fetchWorkspaces);
  const fetchWorkspaceById = useWorkspaceStore(
    (state) => state.fetchWorkspaceById,
  );
  const setActiveWorkspace = useWorkspaceStore(
    (state) => state.setActiveWorkspace,
  );
  const clearError = useWorkspaceStore((state) => state.clearError);

  const notificationProps = useNotifications();

  useEffect(() => {
    fetchWorkspaces().catch(() => {
      // The store already records the error for the UI.
    });
  }, [fetchWorkspaces]);

  const handleWorkspaceChange = (workspace) => {
    setActiveWorkspace(workspace);
    setIsSidebarOpen(false);
  };

  const handleCreateWorkspace = () => {
    setIsSidebarOpen(false);
    navigate("/workspaces");
  };

  const handleRetryWorkspaces = () => {
    clearError();

    fetchWorkspaces({ force: true }).catch(() => {
      // The store records the error for the UI.
    });
  };

  const handleNotificationClick = async (notification) => {
    const { workspaceId, projectId, taskId } =
      getNotificationDestination(notification);

    try {
      if (!notification.isRead) {
        await notificationProps.markAsRead(notification._id);
      }
    } catch {
      // Navigation should remain available if marking as read fails.
    }

    if (workspaceId && workspaceId !== activeWorkspace?._id) {
      try {
        await fetchWorkspaceById(workspaceId);
      } catch {
        return;
      }
    }

    if (taskId && projectId) {
      navigate(`/projects/${projectId}/board`, {
        state: { openTaskId: taskId },
      });
      return;
    }

    if (projectId) {
      navigate(`/projects/${projectId}`);
      return;
    }

    if (workspaceId) {
      navigate(`/workspaces/${workspaceId}`);
      return;
    }

    if (notification.link?.startsWith("/")) {
      navigate(notification.link);
    }
  };

  const connectedNotificationProps = {
    ...notificationProps,

    onRefresh: notificationProps.fetchNotifications,
    onMarkAsRead: notificationProps.markAsRead,
    onMarkAllAsRead: notificationProps.markAllAsRead,
    onDeleteNotification: notificationProps.deleteNotification,
    onDeleteAll: notificationProps.deleteAll,

    onNotificationClick: handleNotificationClick,
  };

  return (
    <div className="h-dvh overflow-hidden bg-background text-foreground">
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        currentPath={location.pathname}
        activeWorkspace={activeWorkspace}
        workspaces={workspaces}
        onWorkspaceChange={handleWorkspaceChange}
        onCreateWorkspace={handleCreateWorkspace}
        isLoading={isLoading}
        error={error}
        onRetry={handleRetryWorkspaces}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((previous) => !previous)}
      />

      <div
        className={`flex h-full min-w-0 flex-col transition-[padding] duration-300 ${
          isSidebarCollapsed ? "lg:pl-20" : "lg:pl-64"
        }`}
      >
        <div className="z-30 shrink-0 border-b border-border bg-background">
          <Navbar
            onMenuClick={() => setIsSidebarOpen(true)}
            notificationProps={connectedNotificationProps}
          />
        </div>

        <div className="shrink-0 border-b border-border bg-background px-4 py-3 sm:px-6 lg:hidden">
          <WorkspaceSwitcher
            workspaces={workspaces}
            activeWorkspace={activeWorkspace}
            onWorkspaceChange={handleWorkspaceChange}
            onCreateWorkspace={handleCreateWorkspace}
            isLoading={isLoading}
            error={error}
            onRetry={handleRetryWorkspaces}
          />
        </div>

        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 lg:p-8">
          <div className="mx-auto w-full max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

export default AppLayout;
