import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  FolderKanban,
  Search,
  RefreshCw,
  Users,
  Building2,
  CircleCheck,
  Clock3,
  Archive,
  Plus,
  Lock,
  Globe,
  Pencil,
} from "lucide-react";

import useWorkspaceStore from "../../stores/workspaceStore";
import projectService from "../../services/projectService";

import Card from "../../components/common/Card";
import Button from "../../components/common/Button";
import EmptyState from "../../components/common/EmptyState";
import Loader from "../../components/common/Loader";
import Modal from "../../components/common/Modal";
import Input from "../../components/common/Input";
import Textarea from "../../components/common/Textarea";

const FILTERS = [
  { value: "all", label: "All projects" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "archived", label: "Archived" },
];

const INITIAL_FORM = {
  name: "",
  description: "",
  visibility: "workspace",
  startDate: "",
  dueDate: "",
};

function formatDate(date) {
  if (!date) return null;

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return null;

  return parsedDate.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function toDateInputValue(date) {
  if (!date) return "";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "";

  return parsedDate.toISOString().slice(0, 10);
}

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    "Unable to load projects. Please try again."
  );
}

function getStatusClasses(status) {
  switch (status) {
    case "active":
      return "bg-success/10 text-success";
    case "completed":
      return "bg-primary/10 text-primary";
    case "archived":
      return "bg-muted text-muted-foreground";
    default:
      return "bg-muted text-muted-foreground";
  }
}

function getStatusIcon(status) {
  switch (status) {
    case "active":
      return Clock3;
    case "completed":
      return CircleCheck;
    case "archived":
      return Archive;
    default:
      return FolderKanban;
  }
}

function ProjectCard({ project, onOpen, onEdit, canEdit }) {
  const StatusIcon = getStatusIcon(project.status);
  const dueDate = formatDate(project.dueDate);

  return (
    <article className="flex h-full min-w-0 flex-col rounded-2xl border border-border bg-card p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <FolderKanban size={21} />
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${getStatusClasses(project.status)}`}
        >
          <StatusIcon size={13} />
          {project.status || "Unknown"}
        </span>
      </div>

      <div className="mt-4 min-w-0 flex-1">
        <h3 className="truncate text-base font-semibold text-foreground">
          {project.name || "Untitled project"}
        </h3>

        <p className="mt-2 min-h-10 break-words text-sm leading-5 text-muted-foreground">
          {project.description || "No description provided."}
        </p>
      </div>

      <div className="mt-5 space-y-3 border-t border-border pt-4">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            <Users size={14} />
            Manager
          </span>

          <span className="max-w-[60%] truncate text-xs font-medium text-foreground">
            {project.manager?.name || "Not assigned"}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            <Building2 size={14} />
            Visibility
          </span>

          <span className="text-xs font-medium capitalize text-foreground">
            {project.visibility || "Private"}
          </span>
        </div>

        {dueDate && (
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              <CalendarDays size={14} />
              Due date
            </span>

            <span className="text-xs font-medium text-foreground">
              {dueDate}
            </span>
          </div>
        )}
      </div>

      <div className="mt-4 border-t border-border pt-3">
        <p className="text-xs text-muted-foreground">
          Created {formatDate(project.createdAt) || "Date unavailable"}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap justify-center gap-2 border-t border-border pt-3">
        <Button type="button" size="sm" onClick={onOpen}>
          View project details
        </Button>

        {canEdit && (
          <Button type="button" size="sm" variant="outline" onClick={onEdit}>
            <Pencil size={14} />
            Edit
          </Button>
        )}
      </div>
    </article>
  );
}

function ProjectCreationModal({ isOpen, onClose, workspaceId, onCreated }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setForm(INITIAL_FORM);
      setErrors({});
      setSubmitError("");
    }
  }, [isOpen]);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));

    setErrors((current) => ({
      ...current,
      [field]: "",
    }));

    setSubmitError("");
  };

  const validateForm = () => {
    const nextErrors = {};
    const name = form.name.trim();

    if (name.length < 2) {
      nextErrors.name = "Project name must contain at least 2 characters.";
    } else if (name.length > 100) {
      nextErrors.name = "Project name cannot exceed 100 characters.";
    }

    if (form.description.length > 1000) {
      nextErrors.description = "Description cannot exceed 1000 characters.";
    }

    if (form.startDate && form.dueDate && form.dueDate < form.startDate) {
      nextErrors.dueDate = "Due date cannot be earlier than start date.";
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!validateForm() || !workspaceId) return;

    setIsSubmitting(true);
    setSubmitError("");

    const projectData = {
      name: form.name.trim(),
      description: form.description.trim(),
      visibility: form.visibility,
      startDate: form.startDate || null,
      dueDate: form.dueDate || null,
    };

    try {
      const createdProject = await projectService.createProject(
        workspaceId,
        projectData,
      );

      onCreated(createdProject);
      onClose();
    } catch (error) {
      setSubmitError(
        error?.response?.data?.message ||
          "Unable to create project. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create a new project"
      description="Set up a project and organize your team's work."
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {submitError && (
          <div
            role="alert"
            className="rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger"
          >
            {submitError}
          </div>
        )}

        <Input
          label="Project name"
          name="name"
          placeholder="e.g. Website Development"
          value={form.name}
          onChange={(event) => updateField("name", event.target.value)}
          error={errors.name}
          required
          maxLength={100}
          autoFocus
        />

        <Textarea
          label="Description"
          name="description"
          placeholder="Describe the purpose and goals of this project..."
          value={form.description}
          onChange={(event) => updateField("description", event.target.value)}
          error={errors.description}
          rows={4}
          maxLength={1000}
        />

        <div className="space-y-2">
          <label className="block text-sm font-medium text-foreground">
            Project visibility
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => updateField("visibility", "workspace")}
              className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                form.visibility === "workspace"
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/40"
              }`}
            >
              <Globe size={19} className="mt-0.5 shrink-0 text-primary" />

              <span>
                <span className="block text-sm font-semibold text-foreground">
                  Workspace
                </span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  Accessible to workspace members.
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => updateField("visibility", "private")}
              className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                form.visibility === "private"
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/40"
              }`}
            >
              <Lock size={19} className="mt-0.5 shrink-0 text-primary" />

              <span>
                <span className="block text-sm font-semibold text-foreground">
                  Private
                </span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  Accessible only to authorized project members and workspace
                  admins.
                </span>
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Start date"
            name="startDate"
            type="date"
            value={form.startDate}
            onChange={(event) => updateField("startDate", event.target.value)}
          />

          <Input
            label="Due date"
            name="dueDate"
            type="date"
            value={form.dueDate}
            onChange={(event) => updateField("dueDate", event.target.value)}
            error={errors.dueDate}
          />
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>

          <Button type="submit" loading={isSubmitting} disabled={isSubmitting}>
            <Plus size={16} />
            Create project
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function EditProjectModal({
  isOpen,
  onClose,
  workspaceId,
  project,
  onUpdated,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [status, setStatus] = useState("active");
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && project) {
      setForm({
        name: project.name || "",
        description: project.description || "",
        visibility: project.visibility || "workspace",
        startDate: toDateInputValue(project.startDate),
        dueDate: toDateInputValue(project.dueDate),
      });

      setStatus(project.status || "active");
      setErrors({});
      setSubmitError("");
    }
  }, [isOpen, project]);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
    setSubmitError("");
  };

  const validateForm = () => {
    const nextErrors = {};
    const name = form.name.trim();

    if (name.length < 2) {
      nextErrors.name = "Project name must contain at least 2 characters.";
    } else if (name.length > 100) {
      nextErrors.name = "Project name cannot exceed 100 characters.";
    }

    if (form.description.length > 1000) {
      nextErrors.description = "Description cannot exceed 1000 characters.";
    }

    if (form.startDate && form.dueDate && form.dueDate < form.startDate) {
      nextErrors.dueDate = "Due date cannot be earlier than start date.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!validateForm() || !workspaceId || !project?._id) return;

    setIsSubmitting(true);
    setSubmitError("");

    const updateData = {
      name: form.name.trim(),
      description: form.description.trim(),
      visibility: form.visibility,
      status,
      startDate: form.startDate || null,
      dueDate: form.dueDate || null,
    };

    try {
      const result = await projectService.updateProject(
        workspaceId,
        project._id,
        updateData,
      );

      onUpdated(result?.project || result);
      onClose();
    } catch (error) {
      const statusCode = error?.response?.status;

      if (statusCode === 403) {
        setSubmitError(
          "You don't have permission to edit this project. Contact your workspace owner or project manager.",
        );
      } else {
        setSubmitError(
          error?.response?.data?.message ||
            "Unable to update project. Please try again.",
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit project"
      description="Update your project information and settings."
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {submitError && (
          <div
            role="alert"
            className="rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger"
          >
            {submitError}
          </div>
        )}

        <Input
          label="Project name"
          name="name"
          value={form.name}
          onChange={(event) => updateField("name", event.target.value)}
          error={errors.name}
          required
          maxLength={100}
        />

        <Textarea
          label="Description"
          name="description"
          value={form.description}
          onChange={(event) => updateField("description", event.target.value)}
          error={errors.description}
          rows={4}
          maxLength={1000}
        />

        <div className="space-y-2">
          <label className="block text-sm font-medium text-foreground">
            Project visibility
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => updateField("visibility", "workspace")}
              className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                form.visibility === "workspace"
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/40"
              }`}
            >
              <Globe size={19} className="mt-0.5 shrink-0 text-primary" />

              <span>
                <span className="block text-sm font-semibold text-foreground">
                  Workspace
                </span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  Accessible to workspace members.
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => updateField("visibility", "private")}
              className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                form.visibility === "private"
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/40"
              }`}
            >
              <Lock size={19} className="mt-0.5 shrink-0 text-primary" />

              <span>
                <span className="block text-sm font-semibold text-foreground">
                  Private
                </span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  Accessible only to authorized project members and workspace
                  admins.
                </span>
              </span>
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="project-status"
            className="block text-sm font-medium text-foreground"
          >
            Project status
          </label>

          <select
            id="project-status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="h-11 w-full rounded-xl border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary"
          >
            <option value="active">Active</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Start date"
            name="startDate"
            type="date"
            value={form.startDate}
            onChange={(event) => updateField("startDate", event.target.value)}
          />

          <Input
            label="Due date"
            name="dueDate"
            type="date"
            value={form.dueDate}
            onChange={(event) => updateField("dueDate", event.target.value)}
            error={errors.dueDate}
          />
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>

          <Button type="submit" loading={isSubmitting} disabled={isSubmitting}>
            <Pencil size={16} />
            Save changes
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function ProjectsPage() {
  const navigate = useNavigate();

  const activeWorkspace = useWorkspaceStore((state) => state.activeWorkspace);
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const hasLoaded = useWorkspaceStore((state) => state.hasLoaded);
  const isLoadingWorkspaces = useWorkspaceStore((state) => state.isLoading);
  const fetchWorkspaces = useWorkspaceStore((state) => state.fetchWorkspaces);

  const [projects, setProjects] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [refreshKey, setRefreshKey] = useState(0);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);

  useEffect(() => {
    if (!hasLoaded && !isLoadingWorkspaces) {
      fetchWorkspaces();
    }
  }, [hasLoaded, isLoadingWorkspaces, fetchWorkspaces]);

  useEffect(() => {
    let isMounted = true;

    const loadProjects = async () => {
      if (!activeWorkspace?._id) {
        setProjects([]);
        setError("");
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError("");

      try {
        const result = await projectService.getWorkspaceProjects(
          activeWorkspace._id,
        );

        if (!isMounted) return;

        const projectList = Array.isArray(result)
          ? result
          : result?.projects || [];

        setProjects(projectList);
      } catch (requestError) {
        if (!isMounted) return;

        setProjects([]);
        setError(getErrorMessage(requestError));
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadProjects();

    return () => {
      isMounted = false;
    };
  }, [activeWorkspace?._id, refreshKey]);

  const filteredProjects = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return projects.filter((project) => {
      const matchesStatus =
        activeFilter === "all" || project.status === activeFilter;

      const managerName = project.manager?.name || "";

      const matchesSearch =
        !normalizedQuery ||
        project.name?.toLowerCase().includes(normalizedQuery) ||
        project.description?.toLowerCase().includes(normalizedQuery) ||
        managerName.toLowerCase().includes(normalizedQuery);

      return matchesStatus && matchesSearch;
    });
  }, [projects, searchQuery, activeFilter]);

  const statusCounts = useMemo(
    () => ({
      all: projects.length,
      active: projects.filter((project) => project.status === "active").length,
      completed: projects.filter((project) => project.status === "completed")
        .length,
      archived: projects.filter((project) => project.status === "archived")
        .length,
    }),
    [projects],
  );

  const handleRefresh = () => {
    setRefreshKey((current) => current + 1);
  };

  const handleProjectCreated = (createdProject) => {
    if (createdProject?._id) {
      setProjects((current) => [
        createdProject,
        ...current.filter((project) => project._id !== createdProject._id),
      ]);
    } else {
      handleRefresh();
    }

    setSearchQuery("");
    setActiveFilter("all");
  };

  const handleProjectUpdated = (updatedProject) => {
    if (!updatedProject?._id) {
      handleRefresh();
      return;
    }

    setProjects((current) =>
      current.map((project) =>
        project._id === updatedProject._id
          ? { ...project, ...updatedProject }
          : project,
      ),
    );
  };

  if (!hasLoaded && isLoadingWorkspaces) {
    return <Loader label="Preparing your projects..." />;
  }

  if (hasLoaded && workspaces.length === 0) {
    return (
      <div className="space-y-5">
        <section>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Projects
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Organize and track your team's work.
          </p>
        </section>

        <EmptyState
          icon={Building2}
          title="No workspace available"
          description="Create or join a workspace before managing projects."
          actionLabel="Explore workspaces"
          onAction={() => navigate("/workspaces")}
        />
      </div>
    );
  }

  if (!activeWorkspace) {
    return <Loader label="Loading your active workspace..." />;
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">
            {activeWorkspace.name}
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Projects
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Manage and track the projects in your active workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" onClick={() => setIsCreateModalOpen(true)}>
            <Plus size={16} />
            Create project
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => navigate("/workspaces")}
          >
            <Building2 size={16} />
            Workspaces
          </Button>

          <Button
            type="button"
            variant="secondary"
            onClick={handleRefresh}
            disabled={isLoading}
          >
            <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
            Refresh
          </Button>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {FILTERS.map((filter) => (
          <button
            key={filter.value}
            type="button"
            onClick={() => setActiveFilter(filter.value)}
            className={`rounded-xl border p-4 text-left transition-colors ${
              activeFilter === filter.value
                ? "border-primary bg-primary/5"
                : "border-border bg-card hover:border-primary/40"
            }`}
          >
            <p className="text-xs font-medium text-muted-foreground">
              {filter.label}
            </p>

            <p className="mt-2 text-2xl font-bold text-foreground">
              {statusCounts[filter.value]}
            </p>
          </button>
        ))}
      </section>

      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search
            size={17}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />

          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search projects or managers..."
            aria-label="Search projects"
            className="h-11 w-full rounded-xl border border-border bg-card pl-10 pr-4 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="shrink-0">Status</span>

          <select
            value={activeFilter}
            onChange={(event) => setActiveFilter(event.target.value)}
            className="h-11 min-w-36 rounded-xl border border-border bg-card px-3 text-sm font-medium text-foreground outline-none focus:border-primary"
          >
            {FILTERS.map((filter) => (
              <option key={filter.value} value={filter.value}>
                {filter.label}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {activeFilter === "all"
                ? "All projects"
                : `${FILTERS.find((filter) => filter.value === activeFilter)?.label} projects`}
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              {filteredProjects.length}{" "}
              {filteredProjects.length === 1 ? "project" : "projects"} found
            </p>
          </div>
        </div>

        {isLoading ? (
          <Card>
            <Loader label="Loading workspace projects..." />
          </Card>
        ) : error ? (
          <Card padding="lg">
            <div className="flex flex-col items-center text-center">
              <p className="text-sm text-danger">{error}</p>

              <Button
                variant="secondary"
                className="mt-4"
                onClick={handleRefresh}
              >
                <RefreshCw size={16} />
                Try again
              </Button>
            </div>
          </Card>
        ) : filteredProjects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title={
              projects.length === 0 ? "No projects yet" : "No matching projects"
            }
            description={
              projects.length === 0
                ? "Create your first project to start organizing your team's work."
                : "Try changing your search or selecting another project status."
            }
            actionLabel={
              projects.length === 0 ? "Create project" : "Clear filters"
            }
            onAction={() => {
              if (projects.length === 0) {
                setIsCreateModalOpen(true);
              } else {
                setSearchQuery("");
                setActiveFilter("all");
              }
            }}
          />
        ) : (
          <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredProjects.map((project) => (
              <ProjectCard
                key={project._id}
                project={project}
                onOpen={() => navigate(`/projects/${project._id}`)}
                onEdit={() => {
                  setSelectedProject(project);
                  setIsEditModalOpen(true);
                }}
                canEdit={
                  ["owner", "admin"].includes(activeWorkspace.membershipRole) ||
                  project.currentUserProjectRole !== "viewer"
                }
              />
            ))}
          </div>
        )}
      </section>

      <Card padding="md">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Building2 size={19} />
            </div>

            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Working in {activeWorkspace.name}
              </h3>

              <p className="mt-1 text-xs text-muted-foreground">
                Your project list reflects the projects you have permission to
                access in this workspace.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate(`/workspaces/${activeWorkspace._id}`)}
          >
            Workspace details
            <ArrowRight size={15} />
          </Button>
        </div>
      </Card>

      <ProjectCreationModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        workspaceId={activeWorkspace._id}
        onCreated={handleProjectCreated}
      />

      <EditProjectModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedProject(null);
        }}
        workspaceId={activeWorkspace._id}
        project={selectedProject}
        onUpdated={handleProjectUpdated}
      />
    </div>
  );
}

export default ProjectsPage;
