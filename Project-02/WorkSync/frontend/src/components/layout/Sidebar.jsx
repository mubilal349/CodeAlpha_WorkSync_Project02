import {
  CheckCircle2,
  CircleHelp,
  FolderKanban,
  LayoutDashboard,
  ListTodo,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Users,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";

import ROUTES from "../../constants/routes";
import WorkspaceSwitcher from "./WorkspaceSwitcher";

const navigationGroups = [
  {
    title: "Overview",
    items: [
      {
        label: "Dashboard",
        path: ROUTES.DASHBOARD,
        icon: LayoutDashboard,
      },
      {
        label: "My Tasks",
        path: ROUTES.MY_TASKS,
        icon: ListTodo,
      },
    ],
  },
  {
    title: "Workspace",
    items: [
      {
        label: "Workspaces",
        path: ROUTES.WORKSPACES,
        icon: Users,
      },
      {
        label: "Projects",
        path: ROUTES.PROJECTS,
        icon: FolderKanban,
      },
    ],
  },
  {
    title: "Preferences",
    items: [
      {
        label: "Settings",
        path: ROUTES.PROFILE_SETTINGS,
        icon: Settings,
      },
    ],
  },
];

function Sidebar({
  isOpen = false,
  onClose,
  currentPath = ROUTES.DASHBOARD,
  activeWorkspace,
  workspaces = [],
  onWorkspaceChange,
  onCreateWorkspace,
  isLoading = false,
  error = null,
  onRetry,
  isCollapsed = false,
  onToggleCollapse,
}) {
  const isActiveRoute = (path) =>
    currentPath === path ||
    (path !== ROUTES.DASHBOARD && currentPath.startsWith(`${path}/`));

  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Close navigation overlay"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh flex-col border-r border-border bg-sidebar transition-all duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        } ${isCollapsed ? "w-64 lg:w-20" : "w-64"}`}
      >
        {/* Brand and sidebar controls */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
          <Link
            to={ROUTES.DASHBOARD}
            onClick={onClose}
            className="flex min-w-0 items-center gap-3"
            aria-label="WorkSync dashboard"
          >
            <img
              src="/images/worksync-logo-3.svg"
              alt="WorkSync"
              className="size-9 shrink-0 object-contain"
            />

            <div className={isCollapsed ? "lg:hidden" : ""}>
              <p className="text-sm font-bold tracking-tight text-sidebar-foreground">
                WorkSync
              </p>
              <p className="text-[10px] text-muted-foreground">
                Better teamwork, together.
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="hidden rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground lg:block"
            >
              {isCollapsed ? (
                <PanelLeftOpen size={18} />
              ) : (
                <PanelLeftClose size={18} />
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation"
              className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted lg:hidden"
            >
              <X size={19} />
            </button>
          </div>
        </div>

        {/* Desktop workspace selector */}
        <div className="hidden shrink-0 border-b border-border p-3 lg:block">
          {isCollapsed ? (
            <div
              className="flex justify-center"
              title={activeWorkspace?.name || "No workspace selected"}
            >
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-sm font-bold text-primary">
                {activeWorkspace?.name?.charAt(0).toUpperCase() || "W"}
              </div>
            </div>
          ) : (
            <>
              <p className="mb-2 px-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Current workspace
              </p>

              <WorkspaceSwitcher
                workspaces={workspaces}
                activeWorkspace={activeWorkspace}
                onWorkspaceChange={onWorkspaceChange}
                onCreateWorkspace={onCreateWorkspace}
                isLoading={isLoading}
                error={error}
                onRetry={onRetry}
              />
            </>
          )}
        </div>

        {/* Main navigation */}
        <nav
          aria-label="Main navigation"
          className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-3"
        >
          {navigationGroups.map((group) => (
            <div key={group.title}>
              {!isCollapsed && (
                <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  {group.title}
                </p>
              )}

              <div className="space-y-1">
                {group.items.map(({ label, path, icon: Icon }) => {
                  const active = isActiveRoute(path);

                  return (
                    <Link
                      key={path}
                      to={path}
                      onClick={onClose}
                      aria-current={active ? "page" : undefined}
                      title={isCollapsed ? label : undefined}
                      className={`group relative flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                        active
                          ? "border-primary/20 bg-primary/10 text-primary shadow-sm"
                          : "border-transparent text-sidebar-foreground hover:bg-muted hover:text-foreground"
                      } ${isCollapsed ? "lg:justify-center lg:px-2" : ""}`}
                    >
                      <Icon
                        size={19}
                        className={`shrink-0 transition-colors ${
                          active
                            ? "text-primary"
                            : "text-muted-foreground group-hover:text-foreground"
                        }`}
                      />

                      <span className={isCollapsed ? "lg:hidden" : ""}>
                        {label}
                      </span>

                      {active && (
                        <span
                          className={`ml-auto flex items-center justify-center ${isCollapsed ? "lg:hidden" : ""}`}
                        >
                          <CheckCircle2 size={17} className="text-primary" />
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Support placeholder */}
          <div className="border-t border-border pt-4">
            {!isCollapsed && (
              <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Support
              </p>
            )}

            <div
              title="Help & Support"
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted-foreground ${
                isCollapsed ? "lg:justify-center lg:px-2" : ""
              }`}
            >
              <CircleHelp size={19} className="shrink-0" />
              <span className={isCollapsed ? "lg:hidden" : ""}>
                Help & Support
              </span>
            </div>
          </div>
        </nav>

        {/* Footer */}
        <div className="shrink-0 border-t border-border p-4">
          <div className={isCollapsed ? "lg:hidden" : ""}>
            <p className="text-xs font-medium text-sidebar-foreground">
              WorkSync
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground">
              Better teamwork, together.
            </p>
          </div>

          {isCollapsed && (
            <div className="hidden justify-center lg:flex">
              <img
                src="/images/worksync-logo-3.svg"
                alt="WorkSync"
                className="size-7 object-contain"
              />
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
