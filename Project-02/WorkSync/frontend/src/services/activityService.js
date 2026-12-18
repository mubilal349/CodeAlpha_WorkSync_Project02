import api from "./api";

const activityService = {
  async getWorkspaceActivity(
    workspaceId,
    { page = 1, limit = 8, sort = "newest" } = {},
  ) {
    if (!workspaceId) {
      throw new Error("A workspace ID is required.");
    }

    const response = await api.get(`/workspaces/${workspaceId}/activity`, {
      params: { page, limit, sort },
    });

    return response.data.data;
  },

  async getProjectActivity(
    workspaceId,
    projectId,
    { page = 1, limit = 8, sort = "newest" } = {},
  ) {
    if (!workspaceId || !projectId) {
      throw new Error("Workspace and project IDs are required.");
    }

    const response = await api.get(
      `/workspaces/${workspaceId}/activity/projects/${projectId}`,
      {
        params: { page, limit, sort },
      },
    );

    return response.data.data;
  },
};

export default activityService;
