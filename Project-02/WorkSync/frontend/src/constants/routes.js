const ROUTES = {
  HOME: "/",
  LOGIN: "/login",
  REGISTER: "/register",
  FORGOT_PASSWORD: "/forgot-password",
  RESET_PASSWORD: "/reset-password",

  ACCEPT_INVITATION: "/accept-invitation",

  DASHBOARD: "/dashboard",
  WORKSPACES: "/workspaces",
  WORKSPACE_DETAILS: "/workspaces/:workspaceId",
  WORKSPACE_SETTINGS: "/workspaces/:workspaceId/settings",

  PROJECTS: "/projects",
  MY_TASKS: "/my-tasks",
  PROJECT_DETAILS: "/projects/:projectId",
  PROJECT_SETTINGS: "/projects/:projectId/settings",
  BOARD: "/projects/:projectId/board",

  PROFILE_SETTINGS: "/settings/profile",
  ACCOUNT_SETTINGS: "/settings/account",

  NOT_FOUND: "*",
};

export default ROUTES;
