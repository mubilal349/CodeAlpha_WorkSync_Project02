import api from "./api";

const userService = {
  async getProfile() {
    const response = await api.get("/users/me");
    return response.data.data;
  },

  async updateProfile(profileData) {
    const response = await api.put("/users/me", profileData);
    return response.data.data;
  },

  async uploadAvatar(file) {
    const formData = new FormData();
    formData.append("avatar", file);

    const response = await api.post("/users/me/avatar", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    return response.data.data;
  },

  async removeAvatar() {
    const response = await api.delete("/users/me/avatar");
    return response.data.data;
  },
};

export default userService;
