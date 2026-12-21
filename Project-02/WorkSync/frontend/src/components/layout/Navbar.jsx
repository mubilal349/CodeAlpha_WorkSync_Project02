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
import NotificationPanel from "./NotificationPanel";

import { useTheme } from "../../context/ThemeContext";
import useAuth from "../../hooks/useAuth";
import ROUTES from "../../constants/routes";

function UserAvatar({ user, size = "size-9" }) {
  const [imageError, setImageError] = useState(false);

  const name = user?.fullName || user?.name || user?.email || "User";
  const initial = name.charAt(0).toUpperCase();

  if (user?.avatar && !imageError) {
    return (
      <img
        src={user.avatar}
        alt={`${name}'s profile`}
        onError={() => setImageError(true)}
        className={`${size} shrink-0 rounded-full border border-border object-cover`}
      />
    );
  }

  return (
    <span
      className={`flex ${size} shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary ring-1 ring-primary/15`}
    >
      {initial}
    </span>
  );
}

function Navbar({ onMenuClick, notificationProps }) {
  const { theme, toggleTheme } = useTheme();
  const { logout, user } = useAuth();

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const profileRef = useRef(null);

  const userName = user?.fullName || user?.name || "User";
  const userEmail = user?.email || "";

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

  const closeProfileMenu = () => setIsProfileOpen(false);

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-border bg-card/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      {/* Left: mobile menu and brand */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation"
          className="rounded-xl p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:hidden"
        >
          <Menu size={21} />
        </button>

        <div
          aria-label="WorkSync dashboard"
          className="flex min-w-0 items-center gap-2.5 rounded-lg"
        >
          <img
            src="/images/worksync-logo-3.svg"
            alt="WorkSync"
            className="size-9 shrink-0 object-contain"
          />

          <div className="min-w-0">
            <h1 className="text-base font-bold leading-tight tracking-tight text-foreground">
              WorkSync
            </h1>
            <p className="hidden text-[10px] leading-tight text-muted-foreground sm:block">
              Better teamwork, together.
            </p>
          </div>
        </div>
      </div>

      {/* Right: actions and account menu */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          className="flex size-10 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
        </button>

        <button
          type="button"
          aria-label="Notifications"
          title="Notifications"
          className="relative flex size-10 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <NotificationPanel {...notificationProps} />
        </button>

        <div className="mx-1 h-7 w-px bg-border" />

        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setIsProfileOpen((previous) => !previous)}
            aria-label="Open profile menu"
            aria-expanded={isProfileOpen}
            aria-haspopup="menu"
            className={`flex items-center gap-2 rounded-xl p-1.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              isProfileOpen ? "bg-muted" : "hover:bg-muted"
            }`}
          >
            <UserAvatar user={user} />

            <span className="hidden max-w-32 text-left sm:block">
              <span className="block truncate text-xs font-semibold text-foreground">
                {userName}
              </span>
              <span className="block text-[10px] text-muted-foreground">
                My account
              </span>
            </span>

            <ChevronDown
              size={15}
              className={`hidden text-muted-foreground transition-transform sm:block ${
                isProfileOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {isProfileOpen && (
            <div
              role="menu"
              aria-label="Account menu"
              className="absolute right-0 top-full z-50 mt-3 w-[min(18rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border bg-card shadow-xl shadow-black/10"
            >
              {/* User information */}
              <div className="border-b border-border p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <UserAvatar user={user} size="size-11" />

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

              {/* Account actions */}
              <div className="space-y-1 p-2">
                <Link
                  to={ROUTES.PROFILE_SETTINGS}
                  onClick={closeProfileMenu}
                  role="menuitem"
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-foreground transition hover:bg-muted"
                >
                  <UserRound size={17} className="text-muted-foreground" />
                  My Profile
                </Link>

                <Link
                  to={ROUTES.ACCOUNT_SETTINGS}
                  onClick={closeProfileMenu}
                  role="menuitem"
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-foreground transition hover:bg-muted"
                >
                  <Settings size={17} className="text-muted-foreground" />
                  Account Settings
                </Link>
              </div>

              {/* Logout */}
              <div className="border-t border-border p-2">
                <button
                  type="button"
                  onClick={handleLogout}
                  role="menuitem"
                  className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-danger transition hover:bg-danger/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
                >
                  <LogOut
                    size={17}
                    className="transition-transform duration-200 group-hover:translate-x-0.5"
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
