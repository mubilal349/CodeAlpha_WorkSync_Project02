import { useCallback, useEffect, useState } from "react";
import {
  MessageCircle,
  Send,
  Pencil,
  Trash2,
  X,
  Check,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import commentService from "../../services/commentService";
import useAuth from "../../hooks/useAuth";
import useWorkspaceStore from "../../stores/workspaceStore";
import Button from "../common/Button";

const PAGE_SIZE = 10;

function getId(value) {
  if (!value) return "";

  return String(typeof value === "object" ? value._id || value.id : value);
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

function mergeComments(existing, incoming) {
  const commentsById = new Map();

  [...existing, ...incoming].forEach((comment) => {
    const id = getId(comment);

    if (id) {
      commentsById.set(id, {
        ...(commentsById.get(id) || {}),
        ...comment,
      });
    }
  });

  return Array.from(commentsById.values()).sort(
    (first, second) =>
      new Date(first.createdAt || 0).getTime() -
      new Date(second.createdAt || 0).getTime(),
  );
}

function TaskComments({ workspaceId, projectId, taskId, commentEvent }) {
  const { user } = useAuth();

  const activeWorkspace = useWorkspaceStore((state) => state.activeWorkspace);

  const [comments, setComments] = useState([]);

  const [pagination, setPagination] = useState({
    page: 1,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
  });

  const [content, setContent] = useState("");
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingContent, setEditingContent] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState(null);

  const [error, setError] = useState("");

  const currentUserId = getId(user);

  const workspaceRole =
    activeWorkspace?.membershipRole || activeWorkspace?.role;

  const isWorkspaceAdmin = ["owner", "admin"].includes(workspaceRole);

  // Load comments from the API.
  const loadComments = useCallback(
    async (page = 1, append = false) => {
      if (!workspaceId || !projectId || !taskId) return;

      if (append) {
        setLoadingMore(true);
      } else {
        setIsLoading(true);
      }

      setError("");

      try {
        const result = await commentService.getTaskComments(
          workspaceId,
          projectId,
          taskId,
          {
            page,
            limit: PAGE_SIZE,
            sort: "oldest",
          },
        );

        const nextComments = result?.comments || [];

        setComments((previous) => mergeComments(previous, nextComments));

        setPagination((previous) => {
          const serverPagination = result?.pagination || {
            page,
            total: nextComments.length,
            totalPages: 1,
            hasNextPage: false,
          };

          return {
            ...serverPagination,
            total: Math.max(serverPagination.total || 0, previous.total),
          };
        });
      } catch (err) {
        setError(err.message || "Unable to load comments.");
      } finally {
        setIsLoading(false);
        setLoadingMore(false);
      }
    },
    [workspaceId, projectId, taskId],
  );

  // Defer initial loading to avoid synchronous state updates in an effect.
  useEffect(() => {
    let isActive = true;

    Promise.resolve().then(() => {
      if (isActive) {
        loadComments(1);
      }
    });

    return () => {
      isActive = false;
    };
  }, [loadComments]);

  // Process incoming real-time comment events.
  useEffect(() => {
    if (!commentEvent?.event || !commentEvent?.payload) {
      return;
    }

    let isActive = true;

    const processCommentEvent = () => {
      if (!isActive) return;

      const { event, payload } = commentEvent;

      if (String(payload.taskId) !== String(taskId)) {
        return;
      }

      const incomingComment = payload.comment;

      const incomingId = getId(incomingComment || payload.commentId);

      if (!incomingId) return;

      // A comment was created.
      if (event === "comment:created" && incomingComment) {
        const alreadyExists = comments.some(
          (comment) => getId(comment) === incomingId,
        );

        setComments((previous) => {
          const exists = previous.some(
            (comment) => getId(comment) === incomingId,
          );

          if (exists) {
            return previous.map((comment) =>
              getId(comment) === incomingId
                ? { ...comment, ...incomingComment }
                : comment,
            );
          }

          return mergeComments(previous, [incomingComment]);
        });

        if (!alreadyExists) {
          setPagination((previous) => ({
            ...previous,
            total: previous.total + 1,
          }));
        }

        return;
      }

      // A comment was edited.
      if (event === "comment:updated" && incomingComment) {
        setComments((previous) =>
          previous.map((comment) =>
            getId(comment) === incomingId
              ? { ...comment, ...incomingComment }
              : comment,
          ),
        );

        return;
      }

      // A comment was deleted.
      if (event === "comment:deleted") {
        const commentExists = comments.some(
          (comment) => getId(comment) === incomingId,
        );

        if (commentExists) {
          setComments((previous) =>
            previous.filter((comment) => getId(comment) !== incomingId),
          );

          setPagination((previous) => ({
            ...previous,
            total: Math.max(0, previous.total - 1),
          }));
        }

        if (editingCommentId === incomingId) {
          setEditingCommentId(null);
          setEditingContent("");
        }
      }
    };

    Promise.resolve().then(processCommentEvent);

    return () => {
      isActive = false;
    };
  }, [commentEvent, taskId, comments, editingCommentId]);

  // Create a comment.
  const handleCreateComment = async (event) => {
    event.preventDefault();

    const trimmedContent = content.trim();

    if (!trimmedContent || isSubmitting) return;

    setIsSubmitting(true);
    setError("");

    try {
      const result = await commentService.createComment(
        workspaceId,
        projectId,
        taskId,
        trimmedContent,
      );

      const newComment = result?.comment || result;

      if (newComment?._id) {
        const commentAlreadyExists = comments.some(
          (comment) => getId(comment) === getId(newComment),
        );

        setComments((previous) => {
          const exists = previous.some(
            (comment) => getId(comment) === getId(newComment),
          );

          if (exists) {
            return previous.map((comment) =>
              getId(comment) === getId(newComment)
                ? { ...comment, ...newComment }
                : comment,
            );
          }

          return mergeComments(previous, [newComment]);
        });

        if (!commentAlreadyExists) {
          setPagination((previous) => ({
            ...previous,
            total: previous.total + 1,
          }));
        }
      } else {
        await loadComments(1);
      }

      setContent("");
    } catch (err) {
      setError(err.message || "Unable to post your comment.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Start editing a comment.
  const handleStartEditing = (comment) => {
    setEditingCommentId(getId(comment));
    setEditingContent(comment.content || "");
    setError("");
  };

  // Cancel editing.
  const handleCancelEditing = () => {
    setEditingCommentId(null);
    setEditingContent("");
  };

  // Update a comment.
  const handleUpdateComment = async (commentId) => {
    const trimmedContent = editingContent.trim();

    if (!trimmedContent || !commentId) return;

    setIsSubmitting(true);
    setError("");

    try {
      const result = await commentService.updateComment(
        workspaceId,
        projectId,
        taskId,
        commentId,
        trimmedContent,
      );

      const updatedComment = result?.comment || result;

      setComments((previous) =>
        previous.map((comment) =>
          getId(comment) === commentId
            ? {
                ...comment,
                ...(updatedComment || {}),
                content: updatedComment?.content || trimmedContent,
              }
            : comment,
        ),
      );

      handleCancelEditing();
    } catch (err) {
      setError(err.message || "Unable to update this comment.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete a comment.
  const handleDeleteComment = async (commentId) => {
    if (!commentId || deletingCommentId) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this comment?",
    );

    if (!confirmed) return;

    setDeletingCommentId(commentId);
    setError("");

    try {
      await commentService.deleteComment(
        workspaceId,
        projectId,
        taskId,
        commentId,
      );

      const commentWasLoaded = comments.some(
        (comment) => getId(comment) === commentId,
      );

      setComments((previous) =>
        previous.filter((comment) => getId(comment) !== commentId),
      );

      if (commentWasLoaded) {
        setPagination((previous) => ({
          ...previous,
          total: Math.max(0, previous.total - 1),
        }));
      }

      if (editingCommentId === commentId) {
        handleCancelEditing();
      }
    } catch (err) {
      setError(err.message || "Unable to delete this comment.");
    } finally {
      setDeletingCommentId(null);
    }
  };

  // Load the next comments page.
  const handleLoadMore = () => {
    if (!pagination.hasNextPage || loadingMore) return;

    loadComments((pagination.page || 1) + 1, true);
  };

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MessageCircle size={18} className="text-muted-foreground" />

          <h3 className="text-sm font-semibold text-foreground">Comments</h3>

          <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
            {pagination.total || 0}
          </span>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-danger/20 bg-danger/5 p-3 text-sm text-danger">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      <form onSubmit={handleCreateComment} className="space-y-3">
        <textarea
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="Write a comment..."
          maxLength={3000}
          rows={3}
          disabled={isSubmitting}
          className="w-full resize-y rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/10 disabled:opacity-60"
        />

        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">
            {content.length}/3000 characters
          </span>

          <Button
            type="submit"
            size="sm"
            disabled={!content.trim() || isSubmitting}
          >
            {isSubmitting ? (
              <LoaderCircle size={15} className="animate-spin" />
            ) : (
              <Send size={15} />
            )}
            Comment
          </Button>
        </div>
      </form>

      <div className="space-y-4">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
            <LoaderCircle size={18} className="animate-spin" />
            Loading comments...
          </div>
        ) : comments.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center">
            <MessageCircle
              size={24}
              className="mx-auto text-muted-foreground"
            />

            <p className="mt-2 text-sm font-medium text-foreground">
              No comments yet
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              Start the conversation by adding a comment.
            </p>
          </div>
        ) : (
          comments.map((comment) => {
            const commentId = getId(comment);
            const author = comment.author || {};
            const authorId = getId(author);

            const isAuthor = authorId === currentUserId;
            const canEdit = isAuthor;
            const canDelete = isAuthor || isWorkspaceAdmin;

            const isEditing = editingCommentId === commentId;
            const isDeleting = deletingCommentId === commentId;

            return (
              <article key={commentId} className="flex gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-xs font-semibold text-primary">
                  {author.avatar ? (
                    <img
                      src={author.avatar}
                      alt={author.name || "Comment author"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    getInitials(author.name)
                  )}
                </div>

                <div className="min-w-0 flex-1 rounded-xl border border-border bg-muted/30 p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {author.name || "Unknown user"}
                      </p>

                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {formatDate(comment.createdAt)}

                        {comment.editedAt && (
                          <span className="ml-2 italic">Edited</span>
                        )}
                      </p>
                    </div>

                    {!isEditing && (canEdit || canDelete) && (
                      <div className="flex items-center gap-1">
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => handleStartEditing(comment)}
                            aria-label="Edit comment"
                            title="Edit comment"
                            className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                          >
                            <Pencil size={14} />
                          </button>
                        )}

                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(commentId)}
                            disabled={isDeleting}
                            aria-label="Delete comment"
                            title="Delete comment"
                            className="rounded-lg p-2 text-muted-foreground transition hover:bg-danger/10 hover:text-danger disabled:opacity-50"
                          >
                            {isDeleting ? (
                              <LoaderCircle
                                size={14}
                                className="animate-spin"
                              />
                            ) : (
                              <Trash2 size={14} />
                            )}
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="mt-3 space-y-3">
                      <textarea
                        value={editingContent}
                        onChange={(event) =>
                          setEditingContent(event.target.value)
                        }
                        rows={3}
                        maxLength={3000}
                        disabled={isSubmitting}
                        className="w-full resize-y rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                      />

                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={handleCancelEditing}
                          disabled={isSubmitting}
                        >
                          <X size={14} />
                          Cancel
                        </Button>

                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleUpdateComment(commentId)}
                          disabled={!editingContent.trim() || isSubmitting}
                          loading={isSubmitting}
                        >
                          <Check size={14} />
                          Save
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-foreground">
                      {comment.content}
                    </p>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>

      {pagination.hasNextPage && !isLoading && (
        <div className="flex justify-center pt-1">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleLoadMore}
            disabled={loadingMore}
          >
            {loadingMore ? (
              <LoaderCircle size={15} className="animate-spin" />
            ) : null}
            Load more comments
          </Button>
        </div>
      )}
    </section>
  );
}

export default TaskComments;
