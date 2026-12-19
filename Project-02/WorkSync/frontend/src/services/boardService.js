import api from "./api";

const boardService = {
  // Retrieve the board belonging to a project.
  getBoard: async (workspaceId, projectId) => {
    const response = await api.get(
      `/workspaces/${workspaceId}/projects/${projectId}/board`,
    );

    return response.data.data;
  },

  // Initialize a project board using backend default columns.
  createBoard: async (workspaceId, projectId, boardData = {}) => {
    const response = await api.post(
      `/workspaces/${workspaceId}/projects/${projectId}/board`,
      boardData,
    );

    return response.data.data;
  },
};

export default boardService;
