import api from "./api";

const invitationService = {
  async createInvitation(workspaceId, invitationData) {
    if (!workspaceId) {
      throw new Error("A workspace ID is required.");
    }

    const response = await api.post(
      `/invitations/workspaces/${workspaceId}`,
      invitationData,
    );

    return response.data.data;
  },

  async getWorkspaceInvitations(workspaceId) {
    if (!workspaceId) {
      throw new Error("A workspace ID is required.");
    }

    const response = await api.get(`/invitations/workspaces/${workspaceId}`);

    return response.data.data;
  },

  async revokeInvitation(workspaceId, invitationId) {
    if (!workspaceId || !invitationId) {
      throw new Error("Workspace and invitation IDs are required.");
    }

    const response = await api.delete(
      `/invitations/workspaces/${workspaceId}/${invitationId}`,
    );

    return response.data.data;
  },

  async acceptInvitation(token) {
    if (!token || typeof token !== "string") {
      throw new Error("A valid invitation token is required.");
    }

    const response = await api.post("/invitations/accept", {
      token,
    });

    return response.data.data;
  },
};

export default invitationService;
