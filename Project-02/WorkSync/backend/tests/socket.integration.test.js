import http from "node:http";
import jwt from "jsonwebtoken";
import { io as createClient } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const JWT_SECRET = "worksync_socket_test_secret_key_2026_only";
const TEST_USER_ID = "65a123456789012345678901";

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

const { default: User } = await import("../src/models/User.js");
const { initializeSocket, getIO, closeSocket } =
  await import("../src/sockets/index.js");

describe("Socket.IO authentication", () => {
  let server;
  let serverAddress;

  beforeAll(async () => {
    User.findById.mockResolvedValue({
      _id: { toString: () => TEST_USER_ID },
      email: "socket-test@example.com",
      name: "Socket Test User",
      avatar: null,
      status: "active",
    });

    server = http.createServer();
    initializeSocket(server);

    await new Promise((resolve) => {
      server.listen(0, "127.0.0.1", resolve);
    });

    serverAddress = `http://127.0.0.1:${server.address().port}`;
  });

  afterAll(async () => {
    await closeSocket();
  });

  const connectClient = (token) => {
    const client = createClient(serverAddress, {
      ...(token ? { auth: { token } } : {}),
      reconnection: false,
      timeout: 5000,
    });

    return client;
  };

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
    const token = jwt.sign({ id: TEST_USER_ID }, JWT_SECRET, {
      expiresIn: "5m",
    });

    const client = connectClient(token);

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

    const token = jwt.sign({ id: TEST_USER_ID }, JWT_SECRET, {
      expiresIn: "5m",
    });

    const client = connectClient(token);

    const errorMessage = await expectConnectionError(client);

    expect(errorMessage).toBe("Your account is currently unavailable.");
  });
});
