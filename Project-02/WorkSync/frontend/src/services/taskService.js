import api from "./api";

const taskService = {
  // Retrieve tasks belonging to a project's board.
  getProjectTasks: async (workspaceId, projectId, filters = {}) => {
    const response = await api.get(
      `/workspaces/${workspaceId}/projects/${projectId}/tasks`,
      {
        params: filters,
      },
    );

    return response.data.data;
  },

  // Retrieve an individual task.
  getTaskById: async (workspaceId, projectId, taskId) => {
    const response = await api.get(
      `/workspaces/${workspaceId}/projects/${projectId}/tasks/${taskId}`,
    );

    return response.data.data;
  },
};

export default taskService;
