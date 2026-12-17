import { Navigate, Outlet } from "react-router-dom";
import React from "react";
import Loader from "../components/common/Loader";
import useAuth from "../hooks/useAuth";

function PublicRoute() {
  const { isAuthenticated, isInitializing, initializeAuth } = useAuth();

  React.useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  if (isInitializing) {
    return <Loader fullScreen label="Checking your session..." />;
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

export default PublicRoute;
