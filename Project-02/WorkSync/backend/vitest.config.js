import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",

    include: [
      "tests/auth.test.js",
      "tests/authMiddleware.test.js",
      "tests/workspace.test.js",
      "tests/authPasswordReset.test.js",
      "tests/task.test.js",
      "tests/comment.test.js",
      "tests/user.test.js",
      "tests/notification.test.js",
      "tests/taskAttachment.test.js",
    ],

    setupFiles: ["./tests/setup.js"],

    testTimeout: 30000,
    hookTimeout: 30000,

    clearMocks: true,
    restoreMocks: true,

    fileParallelism: false,

    sequence: {
      concurrent: false,
    },
  },
});
