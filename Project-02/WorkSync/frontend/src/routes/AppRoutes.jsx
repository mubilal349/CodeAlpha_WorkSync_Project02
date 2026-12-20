import { Navigate, Route, Routes } from "react-router-dom";

import AppLayout from "../components/layout/AppLayout";
import ROUTES from "../constants/routes";
import ProtectedRoute from "./ProtectedRoute";
import PublicRoute from "./PublicRoute";

import LoginPage from "../pages/auth/LoginPage";
import RegisterPage from "../pages/auth/RegisterPage";
import ForgotPasswordPage from "../pages/auth/ForgotPasswordPage";
import ResetPasswordPage from "../pages/auth/ResetPasswordPage";
import DashboardPage from "../pages/dashboard/DashboardPage";
import ProjectsPage from "../pages/projects/ProjectsPage";
import ProjectDetailsPage from "../pages/projects/ProjectDetailsPage";
import BoardPage from "../pages/board/BoardPage";
import MyTasksPage from "../pages/tasks/MyTasksPage";

import WorkspacesPage from "../pages/workspace/WorkspacesPage";
import AcceptInvitationPage from "../pages/workspace/AcceptInvitationPage";
import WorkspaceDetailsPage from "../pages/workspace/WorkspaceDetailsPage";
import WorkspaceSettingsPage from "../pages/workspace/WorkspaceSettingsPage";

import ProfileSettingsPage from "../pages/settings/ProfileSettingsPage";

function PlaceholderPage({ title, description }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-wider text-primary">
        WorkSync
      </p>

      <h1 className="mt-3 text-2xl font-bold tracking-tight">{title}</h1>

      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        {description}
      </p>
    </section>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicRoute />}>
        <Route
          path={ROUTES.HOME}
          element={
            <PlaceholderPage
              title="Welcome to WorkSync"
              description="Your team workspace starts here."
            />
          }
        />

        <Route path={ROUTES.LOGIN} element={<LoginPage />} />
        <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
      </Route>

      <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
      <Route path={ROUTES.RESET_PASSWORD} element={<ResetPasswordPage />} />

      <Route element={<ProtectedRoute />}>
        <Route
          path={ROUTES.ACCEPT_INVITATION}
          element={<AcceptInvitationPage />}
        />

        <Route element={<AppLayout />}>
          <Route path={ROUTES.DASHBOARD} element={<DashboardPage />} />
          <Route path={ROUTES.WORKSPACES} element={<WorkspacesPage />} />

          <Route
            path={ROUTES.WORKSPACE_DETAILS}
            element={<WorkspaceDetailsPage />}
          />

          <Route
            path={ROUTES.WORKSPACE_SETTINGS}
            element={<WorkspaceSettingsPage />}
          />

          <Route path={ROUTES.PROJECTS} element={<ProjectsPage />} />

          <Route
            path={ROUTES.PROJECT_DETAILS}
            element={<ProjectDetailsPage />}
          />

          <Route path={ROUTES.BOARD} element={<BoardPage />} />
          <Route path={ROUTES.MY_TASKS} element={<MyTasksPage />} />

          <Route
            path={ROUTES.PROFILE_SETTINGS}
            element={<ProfileSettingsPage />}
          />

          <Route
            path={ROUTES.ACCOUNT_SETTINGS}
            element={
              <PlaceholderPage
                title="Account settings"
                description="Manage your account preferences."
              />
            }
          />
        </Route>
      </Route>

      <Route
        path={ROUTES.NOT_FOUND}
        element={<Navigate to={ROUTES.HOME} replace />}
      />
    </Routes>
  );
}

export default AppRoutes;
