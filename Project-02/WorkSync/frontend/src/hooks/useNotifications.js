import { useCallback, useEffect, useRef, useState } from "react";

import notificationService from "../services/notificationService";
import { getSocket } from "../lib/socket";
import useAuthStore from "../stores/authStore";

const PAGE_SIZE = 20;

function getNotificationId(notification) {
  return String(notification?._id || notification?.id || "");
}

function sortNotifications(notifications) {
  return [...notifications].sort(
    (first, second) =>
      new Date(second.createdAt || 0) - new Date(first.createdAt || 0),
  );
}

function useNotifications() {
  const token = useAuthStore((state) => state.token);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 0,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const notificationsRef = useRef(notifications);

  useEffect(() => {
    notificationsRef.current = notifications;
  }, [notifications]);

  const fetchNotifications = useCallback(async () => {
    try {
      setError("");

      const result = await notificationService.getNotifications({
        page: 1,
        limit: PAGE_SIZE,
      });

      const loadedNotifications = result?.notifications || [];

      setNotifications(sortNotifications(loadedNotifications));
      setPagination(
        result?.pagination || {
          page: 1,
          limit: PAGE_SIZE,
          total: loadedNotifications.length,
          totalPages: 1,
        },
      );
      setUnreadCount(Number(result?.unreadCount || 0));

      return result;
    } catch (requestError) {
      setError(requestError.message || "Unable to load notifications.");

      throw requestError;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshUnreadCount = useCallback(async () => {
    try {
      const result = await notificationService.getUnreadCount();

      const count =
        typeof result === "number" ? result : Number(result?.unreadCount || 0);

      setUnreadCount(count);

      return count;
    } catch (requestError) {
      console.error(
        "Unable to refresh unread notification count:",
        requestError,
      );
      return null;
    }
  }, []);

  // Load notifications and establish global real-time listeners.
  useEffect(() => {
    if (!token) {
      setNotifications([]);
      setUnreadCount(0);
      setPagination({
        page: 1,
        limit: PAGE_SIZE,
        total: 0,
        totalPages: 0,
      });
      setIsLoading(false);

      return undefined;
    }

    let isActive = true;

    const socket = getSocket(token);

    if (!socket) return undefined;

    const handleNewNotification = (notification) => {
      if (!isActive || !getNotificationId(notification)) return;

      setNotifications((currentNotifications) => {
        const notificationId = getNotificationId(notification);

        const alreadyExists = currentNotifications.some(
          (item) => getNotificationId(item) === notificationId,
        );

        if (alreadyExists) return currentNotifications;

        return sortNotifications([notification, ...currentNotifications]).slice(
          0,
          PAGE_SIZE,
        );
      });

      setPagination((current) => ({
        ...current,
        total: current.total + 1,
      }));
    };

    const handleUnreadCount = (payload) => {
      if (!isActive) return;

      setUnreadCount(Math.max(0, Number(payload?.unreadCount || 0)));
    };

    const handleNotificationRead = (notification) => {
      if (!isActive) return;

      const notificationId = getNotificationId(notification);

      if (!notificationId) return;

      setNotifications((currentNotifications) =>
        currentNotifications.map((item) =>
          getNotificationId(item) === notificationId
            ? {
                ...item,
                ...notification,
                isRead: true,
              }
            : item,
        ),
      );
    };

    const handleAllRead = () => {
      if (!isActive) return;

      setNotifications((currentNotifications) =>
        currentNotifications.map((item) => ({
          ...item,
          isRead: true,
        })),
      );

      setUnreadCount(0);
    };

    const handleNotificationDeleted = (payload) => {
      if (!isActive) return;

      const notificationId = String(
        payload?.notificationId || payload?._id || payload?.id || "",
      );

      if (!notificationId) return;

      const existing = notificationsRef.current.find(
        (item) => getNotificationId(item) === notificationId,
      );

      setNotifications((currentNotifications) =>
        currentNotifications.filter(
          (item) => getNotificationId(item) !== notificationId,
        ),
      );

      setPagination((current) => ({
        ...current,
        total: Math.max(0, current.total - 1),
      }));

      if (existing && !existing.isRead) {
        setUnreadCount((current) => Math.max(0, current - 1));
      }
    };

    const handleAllDeleted = () => {
      if (!isActive) return;

      setNotifications([]);
      setUnreadCount(0);

      setPagination({
        page: 1,
        limit: PAGE_SIZE,
        total: 0,
        totalPages: 0,
      });
    };

    const handleConnect = () => {
      if (!isActive) return;

      // Recover notifications missed while disconnected.
      fetchNotifications().catch(() => {});
    };

    socket.on("notification:new", handleNewNotification);
    socket.on("notification:unread-count", handleUnreadCount);
    socket.on("notification:read", handleNotificationRead);
    socket.on("notification:read-all", handleAllRead);
    socket.on("notification:deleted", handleNotificationDeleted);
    socket.on("notification:deleted-all", handleAllDeleted);
    socket.on("connect", handleConnect);

    fetchNotifications().catch(() => {});

    if (!socket.connected) {
      socket.connect();
    }

    return () => {
      isActive = false;

      socket.off("notification:new", handleNewNotification);
      socket.off("notification:unread-count", handleUnreadCount);
      socket.off("notification:read", handleNotificationRead);
      socket.off("notification:read-all", handleAllRead);
      socket.off("notification:deleted", handleNotificationDeleted);
      socket.off("notification:deleted-all", handleAllDeleted);
      socket.off("connect", handleConnect);
    };
  }, [token, fetchNotifications]);

  const markAsRead = useCallback(
    async (notificationId) => {
      const previousNotifications = notificationsRef.current;

      setNotifications((currentNotifications) =>
        currentNotifications.map((notification) =>
          getNotificationId(notification) === String(notificationId)
            ? { ...notification, isRead: true }
            : notification,
        ),
      );

      try {
        const result = await notificationService.markAsRead(notificationId);

        await refreshUnreadCount();

        return result;
      } catch (requestError) {
        setNotifications(previousNotifications);
        throw requestError;
      }
    },
    [refreshUnreadCount],
  );

  const markAllAsRead = useCallback(async () => {
    const previousNotifications = notificationsRef.current;

    setNotifications((currentNotifications) =>
      currentNotifications.map((notification) => ({
        ...notification,
        isRead: true,
      })),
    );

    setUnreadCount(0);

    try {
      return await notificationService.markAllAsRead();
    } catch (requestError) {
      setNotifications(previousNotifications);
      await refreshUnreadCount();
      throw requestError;
    }
  }, [refreshUnreadCount]);

  const deleteNotification = useCallback(
    async (notificationId) => {
      const previousNotifications = notificationsRef.current;

      setNotifications((currentNotifications) =>
        currentNotifications.filter(
          (notification) =>
            getNotificationId(notification) !== String(notificationId),
        ),
      );

      setPagination((current) => ({
        ...current,
        total: Math.max(0, current.total - 1),
      }));

      try {
        return await notificationService.deleteNotification(notificationId);
      } catch (requestError) {
        setNotifications(previousNotifications);
        await refreshUnreadCount();
        throw requestError;
      }
    },
    [refreshUnreadCount],
  );

  const deleteAll = useCallback(async () => {
    const previousNotifications = notificationsRef.current;

    setNotifications([]);
    setUnreadCount(0);

    setPagination({
      page: 1,
      limit: PAGE_SIZE,
      total: 0,
      totalPages: 0,
    });

    try {
      return await notificationService.deleteAll();
    } catch (requestError) {
      setNotifications(previousNotifications);
      await fetchNotifications();
      throw requestError;
    }
  }, [fetchNotifications]);

  return {
    notifications,
    unreadCount,
    pagination,
    isLoading,
    error,
    fetchNotifications,
    refreshUnreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteAll,
  };
}

export default useNotifications;
