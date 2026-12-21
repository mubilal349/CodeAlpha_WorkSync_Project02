import api from "./api";

const notificationService = {
  getNotifications: async (filters = {}) => {
    const response = await api.get("/notifications", {
      params: filters,
    });

    return response.data.data;
  },

  getUnreadCount: async () => {
    const response = await api.get("/notifications/unread-count");

    return response.data.data;
  },

  markAsRead: async (notificationId) => {
    const response = await api.patch(`/notifications/${notificationId}/read`);

    return response.data.data;
  },

  markAllAsRead: async () => {
    const response = await api.patch("/notifications/read-all");

    return response.data.data;
  },

  deleteNotification: async (notificationId) => {
    const response = await api.delete(`/notifications/${notificationId}`);

    return response.data.data;
  },

  deleteAll: async () => {
    const response = await api.delete("/notifications/all");

    return response.data.data;
  },
};

export default notificationService;
