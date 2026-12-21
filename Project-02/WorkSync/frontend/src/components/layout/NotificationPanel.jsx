import { useEffect, useRef, useState } from "react";
import {
  Bell,
  Check,
  CheckCheck,
  Clock,
  MessageSquare,
  FolderKanban,
  Users,
  Trash2,
  X,
  BriefcaseBusiness,
  Inbox,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

function getNotificationIcon(type) {
  if (type?.includes("comment")) return MessageSquare;
  if (type?.includes("task")) return Check;
  if (type?.includes("project")) return FolderKanban;
  if (type?.includes("workspace")) return Users;

  return BriefcaseBusiness;
}

function getNotificationTime(date) {
  if (!date) return "";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "";

  return formatDistanceToNow(parsedDate, { addSuffix: true });
}

function NotificationPanel({
  notifications = [],
  unreadCount = 0,
  isLoading = false,
  error = "",
  onRefresh,
  onNotificationClick,
  onMarkAsRead,
  onMarkAllAsRead,
  onDeleteNotification,
  onDeleteAll,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const panelRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (panelRef.current && !panelRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleOpen = () => {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);

    if (nextOpen) {
      onRefresh?.();
    }
  };

  const handleNotificationClick = async (notification) => {
    setIsOpen(false);
    await onNotificationClick?.(notification);
  };

  const handleMarkAsRead = async (event, notification) => {
    event.stopPropagation();

    if (notification.isRead) return;

    await onMarkAsRead?.(notification._id);
  };

  const handleDelete = async (event, notification) => {
    event.stopPropagation();
    await onDeleteNotification?.(notification._id);
  };

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={handleOpen}
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        title="Notifications"
        className="relative flex size-10 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <Bell size={19} />

        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex min-w-5 items-center justify-center rounded-full border-2 border-card bg-danger px-1 text-[10px] font-bold leading-4 text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <section
          role="dialog"
          aria-label="Notifications"
          className="
            fixed inset-x-2 top-[4.5rem] z-[100]
            mx-auto flex max-h-[calc(100dvh-5.5rem)] w-auto
            flex-col overflow-hidden rounded-2xl
            border border-border bg-card shadow-2xl shadow-black/15
            sm:absolute sm:inset-x-auto sm:right-0 sm:top-full
            sm:mt-3 sm:mx-0 sm:w-[min(26rem,calc(100vw-2rem))]
            sm:max-h-[min(38rem,calc(100dvh-6rem))]
          "
        >
          {/* Header */}
          <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-3 py-3 sm:px-4 sm:py-4">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-foreground">
                Notifications
              </h2>

              <p className="mt-0.5 text-xs text-muted-foreground">
                {unreadCount > 0
                  ? `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}`
                  : "You're all caught up"}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-0.5">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={onMarkAllAsRead}
                  title="Mark all as read"
                  aria-label="Mark all as read"
                  className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-primary"
                >
                  <CheckCheck size={17} />
                </button>
              )}

              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={onDeleteAll}
                  title="Delete all notifications"
                  aria-label="Delete all notifications"
                  className="rounded-lg p-2 text-muted-foreground transition hover:bg-danger/10 hover:text-danger"
                >
                  <Trash2 size={16} />
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close notifications"
                className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                <X size={17} />
              </button>
            </div>
          </header>

          {/* Notification list */}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {isLoading && notifications.length === 0 ? (
              <div className="flex flex-col items-center gap-3 px-5 py-12 text-center">
                <span className="size-7 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
                <p className="text-sm text-muted-foreground">
                  Loading notifications...
                </p>
              </div>
            ) : error && notifications.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <p className="text-sm text-danger">{error}</p>

                <button
                  type="button"
                  onClick={onRefresh}
                  className="mt-3 text-sm font-semibold text-primary hover:underline"
                >
                  Try again
                </button>
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center px-5 py-12 text-center">
                <div className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                  <Inbox size={25} />
                </div>

                <h3 className="mt-4 text-sm font-semibold text-foreground">
                  No notifications yet
                </h3>

                <p className="mt-1 max-w-56 text-xs leading-5 text-muted-foreground">
                  Updates about your workspaces, projects, and tasks will appear
                  here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {notifications.map((notification) => {
                  const Icon = getNotificationIcon(notification.type);

                  return (
                    <article
                      key={notification._id}
                      className={`group relative flex gap-2.5 px-3 py-3 transition hover:bg-muted/60 sm:gap-3 sm:px-4 sm:py-4 ${
                        !notification.isRead ? "bg-primary/[0.035]" : ""
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleNotificationClick(notification)}
                        className="flex min-w-0 flex-1 gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:gap-3"
                      >
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary sm:size-10">
                          <Icon size={18} />
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="flex items-start justify-between gap-2">
                            <span className="break-words text-sm font-semibold leading-5 text-foreground">
                              {notification.title}
                            </span>

                            {!notification.isRead && (
                              <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
                            )}
                          </span>

                          <span className="mt-1 block break-words text-xs leading-5 text-muted-foreground">
                            {notification.message}
                          </span>

                          <span className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground">
                            <Clock size={12} />
                            {getNotificationTime(notification.createdAt)}
                          </span>
                        </span>
                      </button>

                      <div className="flex shrink-0 flex-col gap-1">
                        {!notification.isRead && (
                          <button
                            type="button"
                            onClick={(event) =>
                              handleMarkAsRead(event, notification)
                            }
                            title="Mark as read"
                            aria-label="Mark notification as read"
                            className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-primary/10 hover:text-primary"
                          >
                            <Check size={15} />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={(event) => handleDelete(event, notification)}
                          title="Delete notification"
                          aria-label="Delete notification"
                          className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-danger/10 hover:text-danger"
                        >
                          <X size={15} />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <footer className="shrink-0 border-t border-border px-3 py-3 sm:px-4">
              <p className="text-center text-[11px] text-muted-foreground">
                Showing your latest {notifications.length} notifications
              </p>
            </footer>
          )}
        </section>
      )}
    </div>
  );
}

export default NotificationPanel;
