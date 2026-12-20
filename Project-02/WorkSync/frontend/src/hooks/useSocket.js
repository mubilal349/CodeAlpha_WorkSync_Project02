import { useEffect, useRef, useState } from "react";

import { getSocket } from "../lib/socket";
import useAuthStore from "../stores/authStore";

const TASK_EVENTS = [
  "task:created",
  "task:updated",
  "task:moved",
  "task:assigned",
  "task:reordered",
  "task:archived",
];

function useSocket({ workspaceId, projectId, enabled = true, onTaskEvent }) {
  const token = useAuthStore((state) => state.token);

  const callbackRef = useRef(onTaskEvent);

  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState("");

  useEffect(() => {
    callbackRef.current = onTaskEvent;
  }, [onTaskEvent]);

  useEffect(() => {
    if (!enabled || !token || !workspaceId || !projectId) {
      return undefined;
    }

    const socket = getSocket(token);

    if (!socket) return undefined;

    let isActive = true;
    let hasJoinedRoom = false;

    const joinProjectRoom = () => {
      if (!isActive) return;

      socket.emit("project:join", { workspaceId, projectId }, (response) => {
        if (!isActive) return;

        if (response?.success) {
          hasJoinedRoom = true;
          setConnectionError("");
        } else {
          hasJoinedRoom = false;
          setConnectionError(
            response?.message || "Unable to join the project room.",
          );
        }
      });
    };

    const handleConnect = () => {
      if (!isActive) return;

      setIsConnected(true);
      setConnectionError("");
      joinProjectRoom();
    };

    const handleDisconnect = () => {
      hasJoinedRoom = false;
      setIsConnected(false);
    };

    const handleConnectError = (error) => {
      if (!isActive) return;

      setIsConnected(false);
      setConnectionError(
        error?.message || "Unable to connect to real-time services.",
      );
    };

    const eventHandlers = TASK_EVENTS.map((event) => {
      const handler = (payload) => {
        if (!isActive) return;

        if (
          payload?.workspaceId !== String(workspaceId) ||
          payload?.projectId !== String(projectId)
        ) {
          return;
        }

        callbackRef.current?.(event, payload);
      };

      socket.on(event, handler);

      return { event, handler };
    });

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);

    if (socket.connected) {
      setIsConnected(true);
      joinProjectRoom();
    } else {
      socket.connect();
    }

    return () => {
      isActive = false;

      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);

      eventHandlers.forEach(({ event, handler }) => {
        socket.off(event, handler);
      });

      if (socket.connected && hasJoinedRoom) {
        socket.emit("project:leave", { workspaceId, projectId });
      }

      socket.disconnect();
      setIsConnected(false);
    };
  }, [enabled, token, workspaceId, projectId]);

  return {
    socketConnected: enabled && isConnected,
    socketError: connectionError,
  };
}

export default useSocket;
