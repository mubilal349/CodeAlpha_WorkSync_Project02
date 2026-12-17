import api from "./api";

const invitationService = {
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
