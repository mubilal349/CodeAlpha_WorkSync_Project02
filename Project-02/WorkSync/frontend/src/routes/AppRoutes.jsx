import { Navigate, Route, Routes } from "react-router-dom";

import AppLayout from "../components/layout/AppLayout";
import ROUTES from "../constants/routes";
import ProtectedRoute from "./ProtectedRoute";
import PublicRoute from "./PublicRoute";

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
        <Route
          path={ROUTES.LOGIN}
          element={
            <PlaceholderPage
              title="Login"
              description="The login page will be implemented next."
            />
          }
        />
        <Route
          path={ROUTES.REGISTER}
          element={
            <PlaceholderPage
              title="Create account"
              description="The registration page will be implemented soon."
            />
          }
        />
        <Route
          path={ROUTES.FORGOT_PASSWORD}
          element={
            <PlaceholderPage
              title="Reset password"
              description="Password recovery will be implemented soon."
            />
          }
        />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route
            path={ROUTES.DASHBOARD}
            element={
              <PlaceholderPage
                title="Dashboard"
                description="Your projects and team activity will appear here."
              />
            }
          />
          <Route
            path={ROUTES.WORKSPACES}
            element={
              <PlaceholderPage
                title="Workspaces"
                description="Manage your team workspaces here."
              />
            }
          />
          <Route
            path={ROUTES.PROJECTS}
            element={
              <PlaceholderPage
                title="Projects"
                description="Your projects will appear here."
              />
            }
          />
          <Route
            path={ROUTES.PROFILE_SETTINGS}
            element={
              <PlaceholderPage
                title="Profile settings"
                description="Manage your profile information."
              />
            }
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
