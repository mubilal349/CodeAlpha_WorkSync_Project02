import {
  BarChart3,
  FolderKanban,
  LayoutDashboard,
  Settings,
  Users,
  X,
  ListTodo,
} from "lucide-react";
import { Link } from "react-router-dom";

const navigationItems = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { label: "Workspaces", path: "/workspaces", icon: Users },
  { label: "Projects", path: "/projects", icon: FolderKanban },
  { label: "My Tasks", path: "/my-tasks", icon: ListTodo },
  { label: "Reports", path: "/reports", icon: BarChart3 },
  { label: "Settings", path: "/settings", icon: Settings },
];

function Sidebar({
  isOpen = false,
  onClose,
  currentPath = "/dashboard",
  activeWorkspace,
}) {
  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Close navigation overlay"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-64 flex-col overflow-hidden border-r border-border bg-sidebar transition-transform duration-300 lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Mobile header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-5 lg:hidden">
          <span className="font-bold text-foreground">Navigation</span>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted"
          >
            <X size={19} />
          </button>
        </div>

        {/* Active workspace */}
        <div className="shrink-0 border-b border-border p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Workspace
          </p>

          <p className="mt-2 truncate text-sm font-semibold text-sidebar-foreground">
            {activeWorkspace?.name || "No workspace selected"}
          </p>
        </div>

        {/* Scrollable navigation */}
        <nav
          className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain p-3"
          aria-label="Main navigation"
        >
          {navigationItems.map(({ label, path, icon: Icon }) => {
            const isActive =
              currentPath === path ||
              (path !== "/dashboard" && currentPath.startsWith(`${path}/`));

            return (
              <Link
                key={path}
                to={path}
                onClick={onClose}
                aria-current={isActive ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-sidebar-foreground hover:bg-muted"
                }`}
              >
                <Icon size={18} />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="shrink-0 border-t border-border bg-sidebar p-4">
          <p className="text-xs text-muted-foreground">
            WorkSync · Better teamwork, together.
          </p>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
