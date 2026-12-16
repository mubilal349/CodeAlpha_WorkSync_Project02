import { beforeEach, describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";
import { env } from "../src/config/env.js";

const { findByIdMock } = vi.hoisted(() => ({
  findByIdMock: vi.fn(),
}));

vi.mock("../src/models/User.js", () => ({
  default: {
    findById: findByIdMock,
  },
}));

import { protect } from "../src/middleware/authMiddleware.js";

const JWT_SECRET = env.JWT_SECRET;

const createToken = (payload, options = {}) =>
  jwt.sign(payload, JWT_SECRET, options);

const createRequest = (token) => ({
  headers: token ? { authorization: `Bearer ${token}` } : {},
});

const runMiddleware = async (req) => {
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };

  const next = vi.fn();

  await protect(req, res, next);

  return { req, res, next };
};

const expectAuthenticationError = (next, statusCode) => {
  expect(next).toHaveBeenCalledOnce();
  expect(next.mock.calls[0][0].statusCode).toBe(statusCode);
};

describe("Authentication middleware", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should reject requests without an authorization header", async () => {
    const { res, next } = await runMiddleware(createRequest());

    expectAuthenticationError(next, 401);
    expect(res.status).not.toHaveBeenCalled();
  });

  it("should reject an invalid token", async () => {
    const { next } = await runMiddleware(createRequest("invalid-token"));

    expectAuthenticationError(next, 401);
    expect(findByIdMock).not.toHaveBeenCalled();
  });

  it("should reject a token without a user ID", async () => {
    const token = createToken({ role: "user" });

    const { next } = await runMiddleware(createRequest(token));

    expectAuthenticationError(next, 401);
    expect(findByIdMock).not.toHaveBeenCalled();
  });

  it("should reject an invalid MongoDB user ID", async () => {
    const token = createToken({ id: "invalid-user-id" });

    const { next } = await runMiddleware(createRequest(token));

    expectAuthenticationError(next, 401);
    expect(findByIdMock).not.toHaveBeenCalled();
  });

  it("should reject an expired token", async () => {
    const token = createToken(
      { id: "507f1f77bcf86cd799439011" },
      { expiresIn: -1 },
    );

    const { next } = await runMiddleware(createRequest(token));

    expectAuthenticationError(next, 401);
    expect(findByIdMock).not.toHaveBeenCalled();
  });

  it("should reject a token belonging to a deleted user", async () => {
    findByIdMock.mockResolvedValue(null);

    const token = createToken({
      id: "507f1f77bcf86cd799439011",
    });

    const { next } = await runMiddleware(createRequest(token));

    expectAuthenticationError(next, 401);
    expect(findByIdMock).toHaveBeenCalledOnce();
  });

  it.each(["suspended", "deactivated"])(
    "should reject a %s user",
    async (status) => {
      findByIdMock.mockResolvedValue({
        _id: "507f1f77bcf86cd799439011",
        status,
      });

      const token = createToken({
        id: "507f1f77bcf86cd799439011",
      });

      const { next } = await runMiddleware(createRequest(token));

      expectAuthenticationError(next, 403);
    },
  );

  it("should authenticate an active user", async () => {
    const user = {
      _id: "507f1f77bcf86cd799439011",
      email: "testuser@example.com",
      name: "Test User",
      avatar: "avatar.png",
      status: "active",
    };

    findByIdMock.mockResolvedValue(user);

    const token = createToken({
      id: user._id,
    });

    const { req, next } = await runMiddleware(createRequest(token));

    expect(findByIdMock).toHaveBeenCalledWith(user._id);
    expect(next).toHaveBeenCalledOnce();
    expect(next).toHaveBeenCalledWith();

    expect(req.user).toEqual({
      id: user._id,
      email: user.email,
      name: user.name,
      avatar: user.avatar,
    });
  });
});
