const createProjectRoom = (workspaceId, projectId) =>
  `workspace:${workspaceId}:project:${projectId}`;

const isValidObjectId = (value) =>
  typeof value === "string" && /^[a-f\d]{24}$/i.test(value);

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

      await socket.join(room);

      return respond({
        success: true,
        message: "Successfully joined the project room.",
        data: {
          workspaceId,
          projectId,
          room,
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

  // Leaving a room does not require a database permission check.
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

      await socket.leave(room);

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

  socket.on("disconnect", (reason) => {
    if (process.env.NODE_ENV !== "production") {
      console.log(`User ${socket.user.id} disconnected: ${reason}`);
    }
  });
};

export default socketHandler;
