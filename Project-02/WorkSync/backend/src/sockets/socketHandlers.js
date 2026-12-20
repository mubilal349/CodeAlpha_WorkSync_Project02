const createProjectRoom = (workspaceId, projectId) =>
  `workspace:${workspaceId}:project:${projectId}`;

const isValidObjectId = (value) =>
  typeof value === "string" && /^[a-f\d]{24}$/i.test(value);

const getPresenceUsers = (sockets) => {
  const users = new Map();

  sockets.forEach((connectedSocket) => {
    const user = connectedSocket.data?.user;

    if (!user?.id || users.has(user.id)) {
      return;
    }

    users.set(user.id, {
      userId: user.id,
      name: user.name,
      avatar: user.avatar || null,
    });
  });

  return Array.from(users.values());
};

const socketHandler = (io, socket) => {
  socket.emit("socket:connected", {
    success: true,
    userId: socket.user.id,
    message: "Connected to WorkSync real-time services.",
  });

  // Join a project room only after verifying database permissions.
  socket.on("project:join", async (payload = {}, acknowledge) => {
    const respond = (result) => {
      if (typeof acknowledge === "function") acknowledge(result);
    };

    try {
      const { workspaceId, projectId } = payload;

      if (!isValidObjectId(workspaceId) || !isValidObjectId(projectId)) {
        return respond({
          success: false,
          message: "Valid workspace and project IDs are required.",
        });
      }

      const [
        { default: Workspace },
        { default: WorkspaceMember },
        { default: Project },
        { default: ProjectMember },
      ] = await Promise.all([
        import("../models/Workspace.js"),
        import("../models/WorkspaceMember.js"),
        import("../models/Project.js"),
        import("../models/ProjectMember.js"),
      ]);

      const workspace = await Workspace.findOne({
        _id: workspaceId,
        status: "active",
      });

      if (!workspace) {
        return respond({
          success: false,
          message: "Workspace not found or unavailable.",
        });
      }

      const workspaceMembership = await WorkspaceMember.findOne({
        workspace: workspaceId,
        user: socket.user.id,
        status: "active",
      });

      if (!workspaceMembership) {
        return respond({
          success: false,
          message: "You do not have access to this workspace.",
        });
      }

      const project = await Project.findOne({
        _id: projectId,
        workspace: workspaceId,
        status: "active",
      });

      if (!project) {
        return respond({
          success: false,
          message: "Project not found or unavailable.",
        });
      }

      const existingMembership = await ProjectMember.findOne({
        project: projectId,
        user: socket.user.id,
      });

      if (existingMembership?.status === "removed") {
        return respond({
          success: false,
          message: "You have been removed from this project.",
        });
      }

      const projectMembership =
        existingMembership?.status === "active" ? existingMembership : null;

      const hasWorkspaceAdminAccess = ["owner", "admin"].includes(
        workspaceMembership.role,
      );

      const hasWorkspaceProjectAccess = project.visibility === "workspace";

      if (
        !projectMembership &&
        !hasWorkspaceAdminAccess &&
        !hasWorkspaceProjectAccess
      ) {
        return respond({
          success: false,
          message: "You do not have access to this project.",
        });
      }

      const room = createProjectRoom(workspaceId, projectId);

      const alreadyJoined = socket.rooms.has(room);

      // Get existing sessions before joining this socket.
      const existingSockets = await io.in(room).fetchSockets();

      const alreadyPresent = existingSockets.some(
        (connectedSocket) => connectedSocket.data?.user?.id === socket.user.id,
      );

      await socket.join(room);

      socket.data.projectRooms.add(room);

      // Notify other project members only when this is the user's
      // first active session in this project.
      if (!alreadyPresent && !alreadyJoined) {
        socket.to(room).emit("presence:joined", {
          workspaceId,
          projectId,
          user: {
            userId: socket.user.id,
            name: socket.user.name,
            avatar: socket.user.avatar || null,
          },
          timestamp: new Date().toISOString(),
        });
      }

      // Return a unique user list, regardless of how many sessions
      // each user currently has open.
      const roomSockets = await io.in(room).fetchSockets();
      const users = getPresenceUsers(roomSockets);

      return respond({
        success: true,
        message: "Successfully joined the project room.",
        data: {
          workspaceId,
          projectId,
          room,
          users,
        },
      });
    } catch (error) {
      console.error("Project room subscription failed:", error);

      return respond({
        success: false,
        message: "Unable to join the project room.",
      });
    }
  });

  // Leave a project room and update presence when the user's
  // final active session leaves.
  socket.on("project:leave", async (payload = {}, acknowledge) => {
    const respond = (result) => {
      if (typeof acknowledge === "function") acknowledge(result);
    };

    try {
      const { workspaceId, projectId } = payload;

      if (!isValidObjectId(workspaceId) || !isValidObjectId(projectId)) {
        return respond({
          success: false,
          message: "Valid workspace and project IDs are required.",
        });
      }

      const room = createProjectRoom(workspaceId, projectId);

      if (!socket.rooms.has(room)) {
        socket.data.projectRooms.delete(room);

        return respond({
          success: true,
          message: "Successfully left the project room.",
          data: {
            workspaceId,
            projectId,
            room,
          },
        });
      }

      await socket.leave(room);

      socket.data.projectRooms.delete(room);

      const remainingSockets = await io.in(room).fetchSockets();

      const hasRemainingSession = remainingSockets.some(
        (connectedSocket) => connectedSocket.data?.user?.id === socket.user.id,
      );

      if (!hasRemainingSession) {
        socket.to(room).emit("presence:left", {
          workspaceId,
          projectId,
          userId: socket.user.id,
          timestamp: new Date().toISOString(),
        });
      }

      return respond({
        success: true,
        message: "Successfully left the project room.",
        data: {
          workspaceId,
          projectId,
          room,
        },
      });
    } catch (error) {
      console.error("Project room unsubscription failed:", error);

      return respond({
        success: false,
        message: "Unable to leave the project room.",
      });
    }
  });

  // Socket.IO automatically removes disconnected sockets from rooms.
  // Check whether another session for this user remains in each room.
  socket.on("disconnect", async (reason) => {
    const projectRooms = [...(socket.data.projectRooms || [])];

    for (const room of projectRooms) {
      try {
        const remainingSockets = await io.in(room).fetchSockets();

        const hasRemainingSession = remainingSockets.some(
          (connectedSocket) =>
            connectedSocket.data?.user?.id === socket.user.id,
        );

        if (!hasRemainingSession) {
          const [, workspaceId, , projectId] = room.split(":");

          io.to(room).emit("presence:left", {
            workspaceId,
            projectId,
            userId: socket.user.id,
            timestamp: new Date().toISOString(),
          });
        }
      } catch (error) {
        console.error("Project presence cleanup failed:", error);
      }
    }

    if (process.env.NODE_ENV !== "production") {
      console.log(`User ${socket.user.id} disconnected: ${reason}`);
    }
  });
};

export default socketHandler;
