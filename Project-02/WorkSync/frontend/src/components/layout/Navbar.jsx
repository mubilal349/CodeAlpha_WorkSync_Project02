import { useEffect, useRef, useState } from "react";
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun,
  UserRound,
} from "lucide-react";
import { Link } from "react-router-dom";

import { useTheme } from "../../context/ThemeContext";
import useAuth from "../../hooks/useAuth";
import ROUTES from "../../constants/routes";

function Navbar({ onMenuClick }) {
  const { theme, toggleTheme } = useTheme();
  const { logout, user } = useAuth();

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const profileRef = useRef(null);

  const userName = user?.fullName || user?.name || "User";
  const userEmail = user?.email || "";
  const userInitial = (user?.fullName || user?.name || user?.email || "U")
    .charAt(0)
    .toUpperCase();

  useEffect(() => {
    function handleClickOutside(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setIsProfileOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleLogout = () => {
    setIsProfileOpen(false);
    logout();
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card/95 px-4 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation"
          className="rounded-lg p-2 text-muted-foreground hover:bg-muted lg:hidden"
        >
          <Menu size={20} />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="flex size-11 items-center justify-center overflow-hidden rounded-xl">
            <img
              src="/images/worksync-logo-3.svg"
              alt="Logo"
              className="size-full object-cover"
            />
          </div>

          <div>
            <h1 className="text-base font-bold tracking-tight text-foreground">
              WorkSync
            </h1>
            <p className="hidden text-[10px] text-muted-foreground sm:block">
              Better teamwork, together.
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          title="Toggle theme"
          className="rounded-xl p-2.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
          {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
        </button>

        <button
          type="button"
          aria-label="Notifications"
          title="Notifications"
          className="relative rounded-xl p-2.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
          <Bell size={19} />
        </button>

        <div className="relative ml-1" ref={profileRef}>
          <button
            type="button"
            onClick={() => setIsProfileOpen((previous) => !previous)}
            aria-label="Open profile menu"
            aria-expanded={isProfileOpen}
            aria-haspopup="menu"
            className="flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-muted"
          >
            <div className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
              {userInitial}
            </div>

            <ChevronDown
              size={16}
              className={`hidden text-muted-foreground transition-transform sm:block ${
                isProfileOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {isProfileOpen && (
            <div
              role="menu"
              className="absolute right-0 top-full z-50 mt-3 w-72 overflow-hidden rounded-2xl border border-border bg-card shadow-xl shadow-black/10"
            >
              <div className="border-b border-border p-4">
                <div className="flex items-center gap-3">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-base font-bold text-primary">
                    {userInitial}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {userName}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {userEmail}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-2">
                <Link
                  to={ROUTES.PROFILE_SETTINGS}
                  onClick={() => setIsProfileOpen(false)}
                  role="menuitem"
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-foreground transition hover:bg-muted"
                >
                  <UserRound size={17} className="text-muted-foreground" />
                  My Profile
                </Link>

                <Link
                  to={ROUTES.ACCOUNT_SETTINGS}
                  onClick={() => setIsProfileOpen(false)}
                  role="menuitem"
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-foreground transition hover:bg-muted"
                >
                  <Settings size={17} className="text-muted-foreground" />
                  Account Settings
                </Link>
              </div>

              <div className="border-t border-border p-2">
                <button
                  type="button"
                  onClick={handleLogout}
                  role="menuitem"
                  className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-danger transition-all duration-200 hover:bg-danger hover:text-danger-foreground hover:shadow-sm active:scale-[0.98]"
                >
                  <LogOut
                    size={17}
                    className="transition-transform duration-200 group-hover:translate-x-1"
                  />
                  Log out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
