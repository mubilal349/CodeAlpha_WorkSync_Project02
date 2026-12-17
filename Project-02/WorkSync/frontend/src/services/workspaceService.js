import api from "./api";

const workspaceService = {
  async getWorkspaces() {
    const response = await api.get("/workspaces");
    return response.data.data;
  },

  async getWorkspaceById(workspaceId) {
    const response = await api.get(`/workspaces/${workspaceId}`);
    return response.data.data;
  },

  async createWorkspace(workspaceData) {
    const response = await api.post("/workspaces", workspaceData);
    return response.data.data;
  },
};

export default workspaceService;
