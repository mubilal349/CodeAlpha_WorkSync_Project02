import api from "./api";

const commentService = {
  // Retrieve comments for a task.
  getTaskComments: async (workspaceId, projectId, taskId, filters = {}) => {
    if (!workspaceId || !projectId || !taskId) {
      throw new Error("Workspace, project, and task IDs are required.");
    }

    const response = await api.get(
      `/workspaces/${workspaceId}/projects/${projectId}/tasks/${taskId}/comments`,
      {
        params: filters,
      },
    );

    return response.data.data;
  },

  // Create a comment on a task.
  createComment: async (workspaceId, projectId, taskId, content) => {
    if (!workspaceId || !projectId || !taskId) {
      throw new Error("Workspace, project, and task IDs are required.");
    }

    const response = await api.post(
      `/workspaces/${workspaceId}/projects/${projectId}/tasks/${taskId}/comments`,
      { content },
    );

    return response.data.data;
  },

  // Edit an existing comment.
  updateComment: async (workspaceId, projectId, taskId, commentId, content) => {
    if (!workspaceId || !projectId || !taskId || !commentId) {
      throw new Error("Required comment identifiers are missing.");
    }

    const response = await api.patch(
      `/workspaces/${workspaceId}/projects/${projectId}/tasks/${taskId}/comments/${commentId}`,
      { content },
    );

    return response.data.data;
  },

  // Delete a comment.
  deleteComment: async (workspaceId, projectId, taskId, commentId) => {
    if (!workspaceId || !projectId || !taskId || !commentId) {
      throw new Error("Required comment identifiers are missing.");
    }

    const response = await api.delete(
      `/workspaces/${workspaceId}/projects/${projectId}/tasks/${taskId}/comments/${commentId}`,
    );

    return response.data.data;
  },
};

export default commentService;
