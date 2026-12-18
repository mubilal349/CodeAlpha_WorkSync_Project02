import api from "./api";

const workspaceService = {
  async getWorkspaces() {
    const response = await api.get("/workspaces");
    return response.data.data;
  },

  async getUniqueWorkspaceMemberCount() {
    const response = await api.get("/workspaces/members/summary");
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

  async updateWorkspace(workspaceId, updateData) {
    if (!workspaceId) {
      throw new Error("A workspace ID is required.");
    }

    const response = await api.patch(`/workspaces/${workspaceId}`, updateData);

    return response.data.data;
  },

  async deleteWorkspace(workspaceId) {
    if (!workspaceId) {
      throw new Error("A workspace ID is required.");
    }

    const response = await api.delete(`/workspaces/${workspaceId}`);
    return response.data.data;
  },

  async getWorkspaceMembers(workspaceId) {
    const response = await api.get(`/workspaces/${workspaceId}/members`);
    return response.data.data;
  },

  async updateWorkspaceMemberRole(workspaceId, memberId, role) {
    const response = await api.patch(
      `/workspaces/${workspaceId}/members/${memberId}`,
      { role },
    );

    return response.data.data;
  },

  async removeWorkspaceMember(workspaceId, memberId) {
    const response = await api.delete(
      `/workspaces/${workspaceId}/members/${memberId}`,
    );

    return response.data.data;
  },
};

export default workspaceService;
