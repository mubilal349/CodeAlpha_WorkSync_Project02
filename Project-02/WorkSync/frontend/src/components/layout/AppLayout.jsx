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
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        currentPath={location.pathname}
        activeWorkspace={activeWorkspace}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar onMenuClick={() => setIsSidebarOpen(true)} />

        <div className="border-b border-border bg-background px-4 py-3 sm:px-6 lg:hidden">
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

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto w-full max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

export default AppLayout;
