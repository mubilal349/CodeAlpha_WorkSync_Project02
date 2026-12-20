import { describe, it, expect } from "vitest";
import request from "supertest";

import app from "../src/app.js";
import User from "../src/models/User.js";

let userCounter = 0;

const createTestUser = () => {
  userCounter += 1;

  return {
    name: "Profile Test User",
    email: `profiletest${userCounter}@example.com`,
    password: "TestPassword123",
  };
};

const registerAndLogin = async (user) => {
  const response = await request(app).post("/api/v1/auth/register").send(user);

  expect(response.status).toBe(201);

  return response.body.data.accessToken;
};

describe("WorkSync User Profile API", () => {
  describe("GET /api/v1/users/me", () => {
    it("should retrieve the authenticated user's profile", async () => {
      const testUser = createTestUser();
      const token = await registerAndLogin(testUser);

      const response = await request(app)
        .get("/api/v1/users/me")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe(testUser.name);
      expect(response.body.data.email).toBe(testUser.email);
      expect(response.body.data.bio).toBe("");
      expect(response.body.data.password).toBeUndefined();
      expect(response.body.data.avatarPublicId).toBeUndefined();
    });

    it("should reject unauthenticated requests", async () => {
      const response = await request(app).get("/api/v1/users/me");

      expect(response.status).toBe(401);
    });
  });

  describe("PUT /api/v1/users/me", () => {
    it("should update the user's name and bio", async () => {
      const testUser = createTestUser();
      const token = await registerAndLogin(testUser);

      const response = await request(app)
        .put("/api/v1/users/me")
        .set("Authorization", `Bearer ${token}`)
        .send({
          name: "Updated Profile Name",
          bio: "Working together with WorkSync.",
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe("Updated Profile Name");
      expect(response.body.data.bio).toBe("Working together with WorkSync.");
    });

    it("should update only the bio", async () => {
      const testUser = createTestUser();
      const token = await registerAndLogin(testUser);

      const response = await request(app)
        .put("/api/v1/users/me")
        .set("Authorization", `Bearer ${token}`)
        .send({
          bio: "A new professional bio.",
        });

      expect(response.status).toBe(200);
      expect(response.body.data.name).toBe(testUser.name);
      expect(response.body.data.bio).toBe("A new professional bio.");
    });

    it("should reject names shorter than two characters", async () => {
      const testUser = createTestUser();
      const token = await registerAndLogin(testUser);

      const response = await request(app)
        .put("/api/v1/users/me")
        .set("Authorization", `Bearer ${token}`)
        .send({
          name: "A",
        });

      expect(response.status).toBe(400);
    });

    it("should reject bio longer than 300 characters", async () => {
      const testUser = createTestUser();
      const token = await registerAndLogin(testUser);

      const response = await request(app)
        .put("/api/v1/users/me")
        .set("Authorization", `Bearer ${token}`)
        .send({
          bio: "a".repeat(301),
        });

      expect(response.status).toBe(400);
    });

    it("should reject an empty profile update", async () => {
      const testUser = createTestUser();
      const token = await registerAndLogin(testUser);

      const response = await request(app)
        .put("/api/v1/users/me")
        .set("Authorization", `Bearer ${token}`)
        .send({});

      expect(response.status).toBe(400);
    });

    it("should not allow changing the account email", async () => {
      const testUser = createTestUser();
      const token = await registerAndLogin(testUser);

      const response = await request(app)
        .put("/api/v1/users/me")
        .set("Authorization", `Bearer ${token}`)
        .send({
          name: "Updated Name",
          email: "another@example.com",
        });

      expect(response.status).toBe(200);
      expect(response.body.data.email).toBe(testUser.email);

      const user = await User.findOne({
        email: testUser.email,
      });

      expect(user.email).toBe(testUser.email);
    });
  });

  describe("POST /api/v1/users/me/avatar", () => {
    it("should reject requests without an avatar file", async () => {
      const testUser = createTestUser();
      const token = await registerAndLogin(testUser);

      const response = await request(app)
        .post("/api/v1/users/me/avatar")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe("DELETE /api/v1/users/me/avatar", () => {
    it("should remove the current avatar", async () => {
      const testUser = createTestUser();

      const user = await User.create({
        ...testUser,
        avatar: "https://example.com/avatar.jpg",
      });

      const loginResponse = await request(app).post("/api/v1/auth/login").send({
        email: testUser.email,
        password: testUser.password,
      });

      const token = loginResponse.body.data.accessToken;

      const response = await request(app)
        .delete("/api/v1/users/me/avatar")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.data.avatar).toBeNull();

      const updatedUser = await User.findById(user._id);

      expect(updatedUser.avatar).toBeNull();
    });
  });
});
