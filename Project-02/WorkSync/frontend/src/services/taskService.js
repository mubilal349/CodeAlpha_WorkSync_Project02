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

  // Retrieve all tasks assigned to the authenticated user.
  getMyTasks: async (filters = {}) => {
    const response = await api.get("/tasks/my-tasks", {
      params: filters,
    });

    return response.data.data;
  },

  // Create a task in a specific board column.
  createTask: async (workspaceId, projectId, taskData) => {
    const response = await api.post(
      `/workspaces/${workspaceId}/projects/${projectId}/tasks`,
      taskData,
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
