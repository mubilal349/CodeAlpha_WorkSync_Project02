import api from "./api";

const taskService = {
  getProjectTasks: async (workspaceId, projectId, filters = {}) => {
    const response = await api.get(
      `/workspaces/${workspaceId}/projects/${projectId}/tasks`,
      { params: filters },
    );

    return response.data.data;
  },

  getMyTasks: async (filters = {}) => {
    const response = await api.get("/tasks/my-tasks", {
      params: filters,
    });

    return response.data.data;
  },

  createTask: async (workspaceId, projectId, taskData) => {
    const response = await api.post(
      `/workspaces/${workspaceId}/projects/${projectId}/tasks`,
      taskData,
    );

    return response.data.data;
  },

  getTaskById: async (workspaceId, projectId, taskId) => {
    const response = await api.get(
      `/workspaces/${workspaceId}/projects/${projectId}/tasks/${taskId}`,
    );

    return response.data.data;
  },

  updateTask: async (workspaceId, projectId, taskId, taskData) => {
    const response = await api.patch(
      `/workspaces/${workspaceId}/projects/${projectId}/tasks/${taskId}`,
      taskData,
    );

    return response.data.data;
  },

  assignTask: async (workspaceId, projectId, taskId, assignees) => {
    const response = await api.patch(
      `/workspaces/${workspaceId}/projects/${projectId}/tasks/${taskId}/assign`,
      { assignees },
    );

    return response.data.data;
  },

  moveTask: async (workspaceId, projectId, taskId, columnId, order) => {
    const response = await api.patch(
      `/workspaces/${workspaceId}/projects/${projectId}/tasks/${taskId}/move`,
      {
        columnId,
        ...(order !== undefined ? { order } : {}),
      },
    );

    return response.data.data;
  },

  reorderTasks: async (workspaceId, projectId, columnId, tasks) => {
    const response = await api.patch(
      `/workspaces/${workspaceId}/projects/${projectId}/tasks/reorder`,
      {
        columnId,
        tasks,
      },
    );

    return response.data.data;
  },

  deleteTask: async (workspaceId, projectId, taskId) => {
    const response = await api.delete(
      `/workspaces/${workspaceId}/projects/${projectId}/tasks/${taskId}`,
    );

    return response.data.data;
  },

  // Task attachments
  getTaskAttachments: async (workspaceId, projectId, taskId) => {
    const response = await api.get(
      `/workspaces/${workspaceId}/projects/${projectId}/tasks/${taskId}/attachments`,
    );

    return response.data.data;
  },

  uploadTaskAttachment: async (
    workspaceId,
    projectId,
    taskId,
    file,
    onUploadProgress,
  ) => {
    const formData = new FormData();
    formData.append("attachment", file);

    const response = await api.post(
      `/workspaces/${workspaceId}/projects/${projectId}/tasks/${taskId}/attachments`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
        onUploadProgress,
      },
    );

    return response.data.data;
  },

  deleteTaskAttachment: async (
    workspaceId,
    projectId,
    taskId,
    attachmentId,
  ) => {
    const response = await api.delete(
      `/workspaces/${workspaceId}/projects/${projectId}/tasks/${taskId}/attachments/${attachmentId}`,
    );

    return response.data.data;
  },
};

export default taskService;
