import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { beforeAll, afterAll, afterEach } from "vitest";

// Configure test environment
process.env.NODE_ENV = "test";
process.env.PORT = "5002";
process.env.CLIENT_URL = "http://localhost:5173";
process.env.JWT_SECRET =
  "worksync_test_secret_key_for_authentication_testing_2026";
process.env.JWT_EXPIRES_IN = "1d";

// Start an isolated in-memory MongoDB instance
const mongoServer = await MongoMemoryServer.create();

process.env.MONGODB_URI = mongoServer.getUri();

// Connect to the test database
beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
});

// Clear database collections after each test
afterEach(async () => {
  const collections = mongoose.connection.collections;

  for (const collection of Object.values(collections)) {
    await collection.deleteMany({});
  }
});

// Close database connection and stop MongoDB
afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongoServer.stop();
});
