import { useCallback, useEffect, useRef, useState } from "react";
import {
  Paperclip,
  Upload,
  FileText,
  FileImage,
  FileSpreadsheet,
  FileArchive,
  File,
  Download,
  Trash2,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";

import taskService from "../../services/taskService";
import useAuth from "../../hooks/useAuth";
import useWorkspaceStore from "../../stores/workspaceStore";
import Button from "../common/Button";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "text/csv",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/zip",
  "application/x-zip-compressed",
]);

function getId(value) {
  if (!value) return "";

  return String(typeof value === "object" ? value._id || value.id : value);
}

function formatDate(value) {
  if (!value) return "Unknown date";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unknown date";

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatFileSize(bytes = 0) {
  if (!bytes) return "0 Bytes";

  const units = ["Bytes", "KB", "MB", "GB"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );

  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

function getFileIcon(attachment) {
  const mimeType = attachment.mimeType || "";

  if (mimeType.startsWith("image/")) return FileImage;
  if (mimeType.includes("spreadsheet") || mimeType.includes("excel")) {
    return FileSpreadsheet;
  }
  if (mimeType.includes("zip")) return FileArchive;
  if (mimeType.includes("pdf") || mimeType.includes("word")) {
    return FileText;
  }

  return File;
}

function TaskAttachments({ workspaceId, projectId, taskId }) {
  const { user } = useAuth();

  const activeWorkspace = useWorkspaceStore((state) => state.activeWorkspace);

  const fileInputRef = useRef(null);

  const [attachments, setAttachments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const currentUserId = getId(user);

  const workspaceRole =
    activeWorkspace?.membershipRole || activeWorkspace?.role;

  const isWorkspaceAdmin = ["owner", "admin"].includes(workspaceRole);

  const loadAttachments = useCallback(async () => {
    if (!workspaceId || !projectId || !taskId) return;

    setIsLoading(true);
    setError("");

    try {
      const result = await taskService.getTaskAttachments(
        workspaceId,
        projectId,
        taskId,
      );

      setAttachments(Array.isArray(result) ? result : []);
    } catch (err) {
      setError(err.message || "Unable to load attachments.");
    } finally {
      setIsLoading(false);
    }
  }, [workspaceId, projectId, taskId]);

  useEffect(() => {
    let active = true;

    Promise.resolve().then(() => {
      if (active) loadAttachments();
    });

    return () => {
      active = false;
    };
  }, [loadAttachments]);

  const validateFile = (file) => {
    if (!file) return "Please select a file.";

    if (!ALLOWED_TYPES.has(file.type)) {
      return "This file type is not supported.";
    }

    if (file.size > MAX_FILE_SIZE) {
      return "File size must not exceed 10 MB.";
    }

    if (file.size === 0) {
      return "Empty files cannot be uploaded.";
    }

    return "";
  };

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];

    if (!file || isUploading) return;

    setError("");
    setSuccess("");

    const validationError = validateFile(file);

    if (validationError) {
      setError(validationError);
      event.target.value = "";
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      const result = await taskService.uploadTaskAttachment(
        workspaceId,
        projectId,
        taskId,
        file,
        (progressEvent) => {
          if (progressEvent.total) {
            const percentage = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total,
            );

            setUploadProgress(percentage);
          }
        },
      );

      const newAttachment = result?.attachment || result;

      if (newAttachment?._id) {
        setAttachments((previous) => [
          newAttachment,
          ...previous.filter((item) => getId(item) !== getId(newAttachment)),
        ]);
      } else {
        await loadAttachments();
      }

      setSuccess("Attachment uploaded successfully.");
    } catch (err) {
      setError(err.message || "Unable to upload attachment.");
    } finally {
      setIsUploading(false);
      setUploadProgress(0);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleDelete = async (attachment) => {
    const attachmentId = getId(attachment);

    if (!attachmentId || deletingId) return;

    const confirmed = window.confirm(
      `Delete "${attachment.originalName}"? This action cannot be undone.`,
    );

    if (!confirmed) return;

    setDeletingId(attachmentId);
    setError("");
    setSuccess("");

    try {
      await taskService.deleteTaskAttachment(
        workspaceId,
        projectId,
        taskId,
        attachmentId,
      );

      setAttachments((previous) =>
        previous.filter((item) => getId(item) !== attachmentId),
      );

      setSuccess("Attachment deleted successfully.");
    } catch (err) {
      setError(err.message || "Unable to delete attachment.");
    } finally {
      setDeletingId(null);
    }
  };

  const canDeleteAttachment = (attachment) => {
    const uploaderId = getId(attachment.uploadedBy);

    return isWorkspaceAdmin || uploaderId === currentUserId;
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Paperclip size={18} className="text-muted-foreground" />

          <h3 className="text-sm font-semibold text-foreground">Attachments</h3>

          <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
            {attachments.length}
          </span>
        </div>

        <Button
          type="button"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
        >
          <Upload size={15} />
          Add attachment
        </Button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf,.doc,.docx,.txt,.csv,.xls,.xlsx,.ppt,.pptx,.zip"
          className="hidden"
          onChange={handleUpload}
          disabled={isUploading}
        />
      </div>

      <p className="text-xs text-muted-foreground">
        Maximum file size: 10 MB. Supported files include images, PDF,
        documents, spreadsheets, presentations, text, CSV and ZIP.
      </p>

      {error && (
        <div
          className="flex items-start gap-2 rounded-xl border border-danger/20 bg-danger/5 p-3 text-sm text-danger"
          role="alert"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2 rounded-xl border border-success/20 bg-success/5 p-3 text-sm text-success">
          <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
          <p>{success}</p>
        </div>
      )}

      {isUploading && (
        <div className="space-y-2 rounded-xl border border-primary/20 bg-primary/5 p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-foreground">
              Uploading attachment...
            </span>

            <span className="font-semibold text-primary">
              {uploadProgress}%
            </span>
          </div>

          <div
            className="h-2 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuenow={uploadProgress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Attachment upload progress"
          >
            <div
              className="h-full rounded-full bg-primary transition-all duration-200"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
          <LoaderCircle size={18} className="animate-spin" />
          Loading attachments...
        </div>
      ) : attachments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center">
          <Paperclip size={26} className="mx-auto text-muted-foreground" />

          <p className="mt-3 text-sm font-medium text-foreground">
            No attachments yet
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            Upload files to keep important task resources together.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {attachments.map((attachment) => {
            const Icon = getFileIcon(attachment);
            const attachmentId = getId(attachment);
            const isDeleting = deletingId === attachmentId;

            const uploader =
              typeof attachment.uploadedBy === "object"
                ? attachment.uploadedBy
                : null;

            return (
              <article
                key={attachmentId}
                className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-background p-3 transition hover:border-primary/30"
              >
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon size={20} />
                </div>

                <div className="min-w-0 flex-1">
                  <a
                    href={attachment.secureUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block truncate text-sm font-semibold text-foreground transition hover:text-primary"
                    title={attachment.originalName}
                  >
                    {attachment.originalName}
                  </a>

                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatFileSize(attachment.size)}
                    {" · "}
                    {formatDate(attachment.createdAt)}
                  </p>

                  {uploader && (
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      Uploaded by {uploader.name || uploader.email || "User"}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <a
                    href={attachment.secureUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${attachment.originalName}`}
                    title="Open attachment"
                    className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-primary"
                  >
                    <Download size={16} />
                  </a>

                  {canDeleteAttachment(attachment) && (
                    <button
                      type="button"
                      onClick={() => handleDelete(attachment)}
                      disabled={isDeleting}
                      aria-label={`Delete ${attachment.originalName}`}
                      title="Delete attachment"
                      className="rounded-lg p-2 text-muted-foreground transition hover:bg-danger/10 hover:text-danger disabled:opacity-50"
                    >
                      {isDeleting ? (
                        <LoaderCircle size={16} className="animate-spin" />
                      ) : (
                        <Trash2 size={16} />
                      )}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {!isLoading && attachments.length > 0 && (
        <div className="flex justify-end">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={loadAttachments}
            disabled={isUploading || Boolean(deletingId)}
          >
            <RefreshCw size={14} />
            Refresh
          </Button>
        </div>
      )}
    </section>
  );
}

export default TaskAttachments;
