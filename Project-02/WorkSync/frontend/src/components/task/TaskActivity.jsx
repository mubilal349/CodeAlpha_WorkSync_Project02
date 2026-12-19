import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  LoaderCircle,
  Clock,
  Plus,
  Pencil,
  ArrowRight,
  UserPlus,
  UserMinus,
  Archive,
  MessageCircle,
  CheckCircle2,
  CircleDot,
  RefreshCw,
} from "lucide-react";

import activityService from "../../services/activityService";
import Button from "../common/Button";

const PAGE_SIZE = 20;

const ACTION_ICONS = {
  "task.created": Plus,
  "task.updated": Pencil,
  "task.moved": ArrowRight,
  "task.assigned": UserPlus,
  "task.unassigned": UserMinus,
  "task.archived": Archive,
  "comment.created": MessageCircle,
  "comment.updated": Pencil,
  "comment.deleted": MessageCircle,
};

function getInitials(name = "") {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "U"
  );
}

function formatDate(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function groupActivitiesByDate(activities) {
  const groups = new Map();

  activities.forEach((activity) => {
    const date = new Date(activity.createdAt);

    if (Number.isNaN(date.getTime())) return;

    const key = date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    if (!groups.has(key)) {
      groups.set(key, []);
    }

    groups.get(key).push(activity);
  });

  return Array.from(groups.entries()).map(([date, items]) => ({
    date,
    items,
  }));
}

function TaskActivity({ workspaceId, projectId, taskId }) {
  const [activities, setActivities] = useState([]);

  const [pagination, setPagination] = useState({
    page: 1,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const loadActivities = useCallback(
    async (page = 1, append = false) => {
      if (!workspaceId || !projectId || !taskId) return;

      if (append) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
      }

      setError("");

      try {
        const result = await activityService.getTaskActivity(
          workspaceId,
          projectId,
          taskId,
          {
            page,
            limit: PAGE_SIZE,
            sort: "newest",
          },
        );

        const nextActivities = result?.activities || [];

        setActivities((previous) =>
          append ? [...previous, ...nextActivities] : nextActivities,
        );

        setPagination(
          result?.pagination || {
            page,
            total: nextActivities.length,
            totalPages: 1,
            hasNextPage: false,
          },
        );
      } catch (err) {
        setError(err.message || "Unable to load task activity.");
      } finally {
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    [workspaceId, projectId, taskId],
  );

  useEffect(() => {
    setActivities([]);
    setPagination({
      page: 1,
      total: 0,
      totalPages: 1,
      hasNextPage: false,
    });

    loadActivities(1);
  }, [loadActivities]);

  const handleLoadMore = () => {
    if (!pagination.hasNextPage || isLoadingMore) return;

    loadActivities((pagination.page || 1) + 1, true);
  };

  const groups = groupActivitiesByDate(activities);

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Activity size={18} className="text-muted-foreground" />

          <h3 className="text-sm font-semibold text-foreground">Activity</h3>

          <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
            {pagination.total || 0}
          </span>
        </div>

        {!isLoading && (
          <button
            type="button"
            onClick={() => loadActivities(1)}
            disabled={isLoading}
            title="Refresh activity"
            aria-label="Refresh activity"
            className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <RefreshCw size={15} />
          </button>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-danger/20 bg-danger/5 p-3 text-sm text-danger">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
          <LoaderCircle size={18} className="animate-spin" />
          Loading activity...
        </div>
      ) : activities.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center">
          <Clock size={26} className="mx-auto text-muted-foreground" />

          <p className="mt-3 text-sm font-medium text-foreground">
            No activity yet
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            Changes and updates to this task will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <div key={group.date}>
              <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {group.date}
              </p>

              <div className="relative space-y-5">
                <div className="absolute bottom-3 left-[17px] top-3 w-px bg-border" />

                {group.items.map((item) => {
                  const Icon = ACTION_ICONS[item.action] || CircleDot;

                  const actor = item.actor || {};

                  return (
                    <article key={item._id} className="relative flex gap-3">
                      <div className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-card">
                        {actor.avatar ? (
                          <img
                            src={actor.avatar}
                            alt={actor.name || "Activity actor"}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-xs font-semibold text-primary">
                            {getInitials(actor.name)}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 rounded-xl border border-border bg-muted/30 p-3">
                        <div className="flex items-start gap-2">
                          <Icon
                            size={15}
                            className="mt-0.5 shrink-0 text-primary"
                          />

                          <div className="min-w-0 flex-1">
                            <p className="break-words text-sm leading-6 text-foreground">
                              <span className="font-semibold">
                                {actor.name || "Unknown user"}
                              </span>{" "}
                              {item.description}
                            </p>

                            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                              <Clock size={12} />

                              <span>{formatDate(item.createdAt)}</span>

                              {item.action === "task.created" && (
                                <span className="inline-flex items-center gap-1 text-success">
                                  <CheckCircle2 size={12} />
                                  Created
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {pagination.hasNextPage && !isLoading && (
        <div className="flex justify-center pt-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleLoadMore}
            disabled={isLoadingMore}
          >
            {isLoadingMore && (
              <LoaderCircle size={15} className="animate-spin" />
            )}
            Load older activity
          </Button>
        </div>
      )}
    </section>
  );
}

export default TaskActivity;
