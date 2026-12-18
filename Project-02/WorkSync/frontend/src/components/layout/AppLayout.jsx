import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";

import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import WorkspaceSwitcher from "./WorkspaceSwitcher";

import useWorkspaceStore from "../../stores/workspaceStore";

function AppLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();

  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const activeWorkspace = useWorkspaceStore((state) => state.activeWorkspace);
  const isLoading = useWorkspaceStore((state) => state.isLoading);
  const error = useWorkspaceStore((state) => state.error);

  const fetchWorkspaces = useWorkspaceStore((state) => state.fetchWorkspaces);
  const setActiveWorkspace = useWorkspaceStore(
    (state) => state.setActiveWorkspace,
  );
  const clearError = useWorkspaceStore((state) => state.clearError);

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
    navigate("/workspaces");
  };

  return (
    <div className="h-dvh overflow-hidden bg-background text-foreground">
      {/* Fixed sidebar */}
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        currentPath={location.pathname}
        activeWorkspace={activeWorkspace}
      />

      {/* Main application area */}
      <div className="flex h-full min-w-0 flex-col lg:pl-64">
        {/* Fixed navbar */}
        <div className="z-30 shrink-0 border-b border-border bg-background">
          <Navbar onMenuClick={() => setIsSidebarOpen(true)} />
        </div>

        {/* Mobile workspace switcher */}
        <div className="shrink-0 border-b border-border bg-background px-4 py-3 sm:px-6 lg:hidden">
          <WorkspaceSwitcher
            workspaces={workspaces}
            activeWorkspace={activeWorkspace}
            onWorkspaceChange={handleWorkspaceChange}
            onCreateWorkspace={handleCreateWorkspace}
            isLoading={isLoading}
            error={error}
            onRetry={() => {
              clearError();
              fetchWorkspaces({ force: true }).catch(() => {});
            }}
          />
        </div>

        {/* Independently scrollable page content */}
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
