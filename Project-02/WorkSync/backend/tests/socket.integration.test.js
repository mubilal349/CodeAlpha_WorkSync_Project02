import http from "node:http";
import jwt from "jsonwebtoken";
import { io as createClient } from "socket.io-client";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const JWT_SECRET = "worksync_socket_test_secret_key_2026_only";
const TEST_USER_ID = "65a123456789012345678901";
const SECOND_USER_ID = "65a123456789012345678904";
const WORKSPACE_ID = "65a123456789012345678902";
const PROJECT_ID = "65a123456789012345678903";

process.env.NODE_ENV = "test";
process.env.PORT = "5003";
process.env.CLIENT_URL = "http://localhost:5173";
process.env.JWT_SECRET = JWT_SECRET;
process.env.JWT_EXPIRES_IN = "1d";
process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/worksync_socket_test";

vi.mock("../src/models/User.js", () => ({
  default: {
    findById: vi.fn(),
  },
}));

vi.mock("../src/models/Workspace.js", () => ({
  default: {
    findOne: vi.fn(),
  },
}));

vi.mock("../src/models/WorkspaceMember.js", () => ({
  default: {
    findOne: vi.fn(),
  },
}));

vi.mock("../src/models/Project.js", () => ({
  default: {
    findOne: vi.fn(),
  },
}));

vi.mock("../src/models/ProjectMember.js", () => ({
  default: {
    findOne: vi.fn(),
  },
}));

const { default: User } = await import("../src/models/User.js");
const { default: Workspace } = await import("../src/models/Workspace.js");
const { default: WorkspaceMember } =
  await import("../src/models/WorkspaceMember.js");
const { default: Project } = await import("../src/models/Project.js");
const { default: ProjectMember } =
  await import("../src/models/ProjectMember.js");

const { initializeSocket, getIO, closeSocket } =
  await import("../src/sockets/index.js");

describe("Socket.IO authentication, project rooms, and presence", () => {
  let server;
  let serverAddress;

  beforeAll(async () => {
    server = http.createServer();
    initializeSocket(server);

    await new Promise((resolve) => {
      server.listen(0, "127.0.0.1", resolve);
    });

    serverAddress = `http://127.0.0.1:${server.address().port}`;
  });

  beforeEach(() => {
    vi.clearAllMocks();

    User.findById.mockImplementation(async (userId) => {
      const id = userId.toString();

      return {
        _id: { toString: () => id },
        email:
          id === SECOND_USER_ID
            ? "second-user@example.com"
            : "socket-test@example.com",
        name: id === SECOND_USER_ID ? "Second User" : "Socket Test User",
        avatar: null,
        status: "active",
      };
    });

    Workspace.findOne.mockResolvedValue({
      _id: WORKSPACE_ID,
      status: "active",
    });

    WorkspaceMember.findOne.mockResolvedValue({
      workspace: WORKSPACE_ID,
      user: TEST_USER_ID,
      role: "member",
      status: "active",
    });

    Project.findOne.mockResolvedValue({
      _id: PROJECT_ID,
      workspace: WORKSPACE_ID,
      visibility: "private",
      status: "active",
    });

    ProjectMember.findOne.mockResolvedValue({
      project: PROJECT_ID,
      user: TEST_USER_ID,
      role: "contributor",
      status: "active",
    });
  });

  afterAll(async () => {
    await closeSocket();
  });

  const createToken = (userId = TEST_USER_ID) =>
    jwt.sign({ id: userId }, JWT_SECRET, {
      expiresIn: "5m",
    });

  const connectClient = (token) => {
    const client = createClient(serverAddress, {
      ...(token ? { auth: { token } } : {}),
      reconnection: false,
      timeout: 5000,
    });

    return client;
  };

  const connectAuthenticatedClient = async (userId = TEST_USER_ID) => {
    const client = connectClient(createToken(userId));

    await new Promise((resolve, reject) => {
      client.once("connect", resolve);
      client.once("connect_error", reject);
    });

    return client;
  };

  const emitWithAcknowledgment = (client, event, payload) =>
    new Promise((resolve) => {
      client.emit(event, payload, resolve);
    });

  const expectConnectionError = async (client) => {
    try {
      await new Promise((resolve, reject) => {
        client.once("connect", resolve);
        client.once("connect_error", reject);
      });

      throw new Error("Expected Socket.IO connection to be rejected.");
    } catch (error) {
      expect(error.message).not.toBe(
        "Expected Socket.IO connection to be rejected.",
      );

      return error.message;
    } finally {
      client.disconnect();
    }
  };

  it("authenticates a user and joins their private room", async () => {
    const client = connectClient(createToken());

    try {
      const connectedEvent = new Promise((resolve, reject) => {
        client.once("socket:connected", resolve);
        client.once("connect_error", reject);
      });

      await new Promise((resolve, reject) => {
        client.once("connect", resolve);
        client.once("connect_error", reject);
      });

      const payload = await connectedEvent;

      expect(payload.success).toBe(true);
      expect(payload.userId).toBe(TEST_USER_ID);

      const roomSockets = await getIO()
        .in(`user:${TEST_USER_ID}`)
        .fetchSockets();

      expect(roomSockets).toHaveLength(1);
      expect(User.findById).toHaveBeenCalledWith(TEST_USER_ID);
    } finally {
      client.disconnect();
    }
  });

  it("rejects connections without an authentication token", async () => {
    const client = connectClient();

    const errorMessage = await expectConnectionError(client);

    expect(errorMessage).toBe("Authentication required.");
  });

  it("rejects connections with an invalid JWT", async () => {
    const client = connectClient("invalid.jwt.token");

    const errorMessage = await expectConnectionError(client);

    expect(errorMessage).toBe("Invalid or expired authentication token.");
  });

  it("rejects connections for inactive users", async () => {
    User.findById.mockResolvedValueOnce({
      _id: { toString: () => TEST_USER_ID },
      email: "inactive@example.com",
      name: "Inactive User",
      avatar: null,
      status: "suspended",
    });

    const client = connectClient(createToken());

    const errorMessage = await expectConnectionError(client);

    expect(errorMessage).toBe("Your account is currently unavailable.");
  });

  it("allows an authorized project member to join a project room", async () => {
    const client = await connectAuthenticatedClient();

    try {
      const response = await emitWithAcknowledgment(client, "project:join", {
        workspaceId: WORKSPACE_ID,
        projectId: PROJECT_ID,
      });

      expect(response.success).toBe(true);

      const room = `workspace:${WORKSPACE_ID}:project:${PROJECT_ID}`;

      expect(response.data.room).toBe(room);

      const roomSockets = await getIO().in(room).fetchSockets();

      expect(roomSockets).toHaveLength(1);
    } finally {
      client.disconnect();
    }
  });

  it("rejects invalid workspace or project IDs", async () => {
    const client = await connectAuthenticatedClient();

    try {
      const response = await emitWithAcknowledgment(client, "project:join", {
        workspaceId: "invalid",
        projectId: PROJECT_ID,
      });

      expect(response.success).toBe(false);
      expect(response.message).toBe(
        "Valid workspace and project IDs are required.",
      );

      expect(Workspace.findOne).not.toHaveBeenCalled();
    } finally {
      client.disconnect();
    }
  });

  it("rejects users without active workspace membership", async () => {
    WorkspaceMember.findOne.mockResolvedValueOnce(null);

    const client = await connectAuthenticatedClient();

    try {
      const response = await emitWithAcknowledgment(client, "project:join", {
        workspaceId: WORKSPACE_ID,
        projectId: PROJECT_ID,
      });

      expect(response.success).toBe(false);
      expect(response.message).toBe(
        "You do not have access to this workspace.",
      );

      expect(Project.findOne).not.toHaveBeenCalled();
    } finally {
      client.disconnect();
    }
  });

  it("rejects users explicitly removed from a project", async () => {
    ProjectMember.findOne.mockResolvedValueOnce({
      project: PROJECT_ID,
      user: TEST_USER_ID,
      status: "removed",
    });

    const client = await connectAuthenticatedClient();

    try {
      const response = await emitWithAcknowledgment(client, "project:join", {
        workspaceId: WORKSPACE_ID,
        projectId: PROJECT_ID,
      });

      expect(response.success).toBe(false);
      expect(response.message).toBe("You have been removed from this project.");
    } finally {
      client.disconnect();
    }
  });

  it("rejects non-members from private projects", async () => {
    ProjectMember.findOne.mockResolvedValueOnce(null);

    const client = await connectAuthenticatedClient();

    try {
      const response = await emitWithAcknowledgment(client, "project:join", {
        workspaceId: WORKSPACE_ID,
        projectId: PROJECT_ID,
      });

      expect(response.success).toBe(false);
      expect(response.message).toBe("You do not have access to this project.");
    } finally {
      client.disconnect();
    }
  });

  it("allows active workspace members to join workspace-visible projects", async () => {
    Project.findOne.mockResolvedValueOnce({
      _id: PROJECT_ID,
      workspace: WORKSPACE_ID,
      visibility: "workspace",
      status: "active",
    });

    ProjectMember.findOne.mockResolvedValueOnce(null);

    const client = await connectAuthenticatedClient();

    try {
      const response = await emitWithAcknowledgment(client, "project:join", {
        workspaceId: WORKSPACE_ID,
        projectId: PROJECT_ID,
      });

      expect(response.success).toBe(true);
    } finally {
      client.disconnect();
    }
  });

  it("rejects archived projects", async () => {
    Project.findOne.mockResolvedValueOnce(null);

    const client = await connectAuthenticatedClient();

    try {
      const response = await emitWithAcknowledgment(client, "project:join", {
        workspaceId: WORKSPACE_ID,
        projectId: PROJECT_ID,
      });

      expect(response.success).toBe(false);
      expect(response.message).toBe("Project not found or unavailable.");
    } finally {
      client.disconnect();
    }
  });

  it("allows workspace admins to join private projects", async () => {
    WorkspaceMember.findOne.mockResolvedValueOnce({
      workspace: WORKSPACE_ID,
      user: TEST_USER_ID,
      role: "admin",
      status: "active",
    });

    ProjectMember.findOne.mockResolvedValueOnce(null);

    const client = await connectAuthenticatedClient();

    try {
      const response = await emitWithAcknowledgment(client, "project:join", {
        workspaceId: WORKSPACE_ID,
        projectId: PROJECT_ID,
      });

      expect(response.success).toBe(true);
    } finally {
      client.disconnect();
    }
  });

  it("allows a user to leave a project room", async () => {
    const client = await connectAuthenticatedClient();

    try {
      const joinResponse = await emitWithAcknowledgment(
        client,
        "project:join",
        { workspaceId: WORKSPACE_ID, projectId: PROJECT_ID },
      );

      expect(joinResponse.success).toBe(true);

      const leaveResponse = await emitWithAcknowledgment(
        client,
        "project:leave",
        { workspaceId: WORKSPACE_ID, projectId: PROJECT_ID },
      );

      expect(leaveResponse.success).toBe(true);

      const room = `workspace:${WORKSPACE_ID}:project:${PROJECT_ID}`;

      const roomSockets = await getIO().in(room).fetchSockets();

      expect(roomSockets).toHaveLength(0);
    } finally {
      client.disconnect();
    }
  });

  // Live User Presence tests

  it("returns unique project members in the presence snapshot", async () => {
    const firstClient = await connectAuthenticatedClient(TEST_USER_ID);
    const secondClient = await connectAuthenticatedClient(SECOND_USER_ID);

    try {
      const firstResponse = await emitWithAcknowledgment(
        firstClient,
        "project:join",
        { workspaceId: WORKSPACE_ID, projectId: PROJECT_ID },
      );

      expect(firstResponse.success).toBe(true);
      expect(firstResponse.data.users).toHaveLength(1);

      const secondResponse = await emitWithAcknowledgment(
        secondClient,
        "project:join",
        { workspaceId: WORKSPACE_ID, projectId: PROJECT_ID },
      );

      expect(secondResponse.success).toBe(true);
      expect(secondResponse.data.users).toHaveLength(2);

      expect(secondResponse.data.users).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            userId: TEST_USER_ID,
            name: "Socket Test User",
          }),
          expect.objectContaining({
            userId: SECOND_USER_ID,
            name: "Second User",
          }),
        ]),
      );
    } finally {
      firstClient.disconnect();
      secondClient.disconnect();
    }
  });

  it("broadcasts presence joined and left events", async () => {
    const firstClient = await connectAuthenticatedClient(TEST_USER_ID);
    const secondClient = await connectAuthenticatedClient(SECOND_USER_ID);

    try {
      const joinedResponse = await emitWithAcknowledgment(
        firstClient,
        "project:join",
        { workspaceId: WORKSPACE_ID, projectId: PROJECT_ID },
      );

      expect(joinedResponse.success).toBe(true);

      const joinedEvent = new Promise((resolve) => {
        firstClient.once("presence:joined", resolve);
      });

      const secondJoinResponse = await emitWithAcknowledgment(
        secondClient,
        "project:join",
        { workspaceId: WORKSPACE_ID, projectId: PROJECT_ID },
      );

      expect(secondJoinResponse.success).toBe(true);

      const joinedPayload = await joinedEvent;

      expect(joinedPayload.user).toEqual({
        userId: SECOND_USER_ID,
        name: "Second User",
        avatar: null,
      });

      const leftEvent = new Promise((resolve) => {
        firstClient.once("presence:left", resolve);
      });

      const leaveResponse = await emitWithAcknowledgment(
        secondClient,
        "project:leave",
        { workspaceId: WORKSPACE_ID, projectId: PROJECT_ID },
      );

      expect(leaveResponse.success).toBe(true);

      const leftPayload = await leftEvent;

      expect(leftPayload.userId).toBe(SECOND_USER_ID);
      expect(leftPayload.workspaceId).toBe(WORKSPACE_ID);
      expect(leftPayload.projectId).toBe(PROJECT_ID);
    } finally {
      firstClient.disconnect();
      secondClient.disconnect();
    }
  });

  it("keeps a user present until their final session leaves", async () => {
    const watcher = await connectAuthenticatedClient(TEST_USER_ID);
    const firstSession = await connectAuthenticatedClient(SECOND_USER_ID);
    const secondSession = await connectAuthenticatedClient(SECOND_USER_ID);

    try {
      await emitWithAcknowledgment(watcher, "project:join", {
        workspaceId: WORKSPACE_ID,
        projectId: PROJECT_ID,
      });

      await emitWithAcknowledgment(firstSession, "project:join", {
        workspaceId: WORKSPACE_ID,
        projectId: PROJECT_ID,
      });

      const secondJoinResponse = await emitWithAcknowledgment(
        secondSession,
        "project:join",
        { workspaceId: WORKSPACE_ID, projectId: PROJECT_ID },
      );

      expect(secondJoinResponse.success).toBe(true);

      const room = `workspace:${WORKSPACE_ID}:project:${PROJECT_ID}`;

      const initialSockets = await getIO().in(room).fetchSockets();

      expect(
        initialSockets.filter(
          (connectedSocket) => connectedSocket.data.user.id === SECOND_USER_ID,
        ),
      ).toHaveLength(2);

      await emitWithAcknowledgment(firstSession, "project:leave", {
        workspaceId: WORKSPACE_ID,
        projectId: PROJECT_ID,
      });

      const remainingSockets = await getIO().in(room).fetchSockets();

      expect(
        remainingSockets.filter(
          (connectedSocket) => connectedSocket.data.user.id === SECOND_USER_ID,
        ),
      ).toHaveLength(1);

      const leftEvent = new Promise((resolve) => {
        watcher.once("presence:left", resolve);
      });

      secondSession.disconnect();

      const leftPayload = await leftEvent;

      expect(leftPayload.userId).toBe(SECOND_USER_ID);
    } finally {
      watcher.disconnect();
      firstSession.disconnect();
      secondSession.disconnect();
    }
  });
});
