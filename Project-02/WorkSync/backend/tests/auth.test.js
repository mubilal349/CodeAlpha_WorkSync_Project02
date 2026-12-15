import { describe, it, expect } from "vitest";
import request from "supertest";

import app from "../src/app.js";
import User from "../src/models/User.js";

describe("WorkSync Authentication API", () => {
  const testUser = {
    name: "Test User",
    email: "testuser@example.com",
    password: "TestPassword123",
  };

  let accessToken;

  // Registration
  describe("POST /api/v1/auth/register", () => {
    it("should register a new user successfully", async () => {
      const response = await request(app)
        .post("/api/v1/auth/register")
        .send(testUser);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe(testUser.email);
      expect(response.body.data.user.name).toBe(testUser.name);
      expect(response.body.data.accessToken).toBeDefined();

      expect(response.body.data.user.password).toBeUndefined();

      accessToken = response.body.data.accessToken;
    });

    it("should reject duplicate email registration", async () => {
      await User.create(testUser);

      const response = await request(app)
        .post("/api/v1/auth/register")
        .send(testUser);

      expect(response.status).toBe(409);
      expect(response.body.success).toBe(false);
    });

    it("should reject invalid registration data", async () => {
      const response = await request(app).post("/api/v1/auth/register").send({
        name: "A",
        email: "invalid-email",
        password: "123",
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  // Login
  describe("POST /api/v1/auth/login", () => {
    it("should log in an existing user successfully", async () => {
      await User.create(testUser);

      const response = await request(app).post("/api/v1/auth/login").send({
        email: testUser.email,
        password: testUser.password,
      });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.accessToken).toBeDefined();
      expect(response.body.data.user.email).toBe(testUser.email);
      expect(response.body.data.user.password).toBeUndefined();

      accessToken = response.body.data.accessToken;
    });

    it("should reject an incorrect password", async () => {
      await User.create(testUser);

      const response = await request(app).post("/api/v1/auth/login").send({
        email: testUser.email,
        password: "WrongPassword123",
      });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it("should reject a nonexistent email", async () => {
      const response = await request(app).post("/api/v1/auth/login").send({
        email: "unknown@example.com",
        password: testUser.password,
      });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  // Current authenticated user
  describe("GET /api/v1/auth/me", () => {
    it("should return the authenticated user's profile", async () => {
      await User.create(testUser);

      const loginResponse = await request(app).post("/api/v1/auth/login").send({
        email: testUser.email,
        password: testUser.password,
      });

      const token = loginResponse.body.data.accessToken;

      const response = await request(app)
        .get("/api/v1/auth/me")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.email).toBe(testUser.email);
      expect(response.body.data.password).toBeUndefined();
    });

    it("should reject requests without an access token", async () => {
      const response = await request(app).get("/api/v1/auth/me");

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it("should reject an invalid access token", async () => {
      const response = await request(app)
        .get("/api/v1/auth/me")
        .set("Authorization", "Bearer invalid-token");

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });
});
