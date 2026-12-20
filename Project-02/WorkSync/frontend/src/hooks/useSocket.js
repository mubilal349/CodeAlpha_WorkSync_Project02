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

const COMMENT_EVENTS = [
  "comment:created",
  "comment:updated",
  "comment:deleted",
];

const PRESENCE_EVENTS = ["presence:joined", "presence:left"];

function useSocket({
  workspaceId,
  projectId,
  enabled = true,
  onTaskEvent,
  onPresenceEvent,
  onCommentEvent,
}) {
  const token = useAuthStore((state) => state.token);

  const taskCallbackRef = useRef(onTaskEvent);
  const presenceCallbackRef = useRef(onPresenceEvent);
  const commentCallbackRef = useRef(onCommentEvent);

  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState("");

  useEffect(() => {
    taskCallbackRef.current = onTaskEvent;
  }, [onTaskEvent]);

  useEffect(() => {
    presenceCallbackRef.current = onPresenceEvent;
  }, [onPresenceEvent]);

  useEffect(() => {
    commentCallbackRef.current = onCommentEvent;
  }, [onCommentEvent]);

  useEffect(() => {
    if (!enabled || !token || !workspaceId || !projectId) {
      return undefined;
    }

    const socket = getSocket(token);

    if (!socket) return undefined;

    let isActive = true;
    let hasJoinedRoom = false;

    const matchesProject = (payload) =>
      String(payload?.workspaceId) === String(workspaceId) &&
      String(payload?.projectId) === String(projectId);

    const handlePresenceEvent = (event, payload) => {
      if (!isActive || !matchesProject(payload)) return;

      presenceCallbackRef.current?.(event, payload);
    };

    const joinProjectRoom = () => {
      if (!isActive) return;

      socket.emit("project:join", { workspaceId, projectId }, (response) => {
        if (!isActive) return;

        if (response?.success) {
          hasJoinedRoom = true;
          setConnectionError("");

          presenceCallbackRef.current?.(
            "presence:snapshot",
            response.data?.users || [],
          );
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

      presenceCallbackRef.current?.("presence:snapshot", []);
    };

    const handleConnectError = (error) => {
      if (!isActive) return;

      setIsConnected(false);
      setConnectionError(
        error?.message || "Unable to connect to real-time services.",
      );
    };

    const taskEventHandlers = TASK_EVENTS.map((event) => {
      const handler = (payload) => {
        if (!isActive || !matchesProject(payload)) return;

        taskCallbackRef.current?.(event, payload);
      };

      socket.on(event, handler);

      return { event, handler };
    });

    const commentEventHandlers = COMMENT_EVENTS.map((event) => {
      const handler = (payload) => {
        if (!isActive || !matchesProject(payload)) return;

        commentCallbackRef.current?.(event, payload);
      };

      socket.on(event, handler);

      return { event, handler };
    });

    const presenceEventHandlers = PRESENCE_EVENTS.map((event) => {
      const handler = (payload) => {
        handlePresenceEvent(event, payload);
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

      taskEventHandlers.forEach(({ event, handler }) => {
        socket.off(event, handler);
      });

      commentEventHandlers.forEach(({ event, handler }) => {
        socket.off(event, handler);
      });

      presenceEventHandlers.forEach(({ event, handler }) => {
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
