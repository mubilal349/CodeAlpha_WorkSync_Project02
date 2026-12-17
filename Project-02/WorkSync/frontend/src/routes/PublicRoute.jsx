import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";

import Loader from "../components/common/Loader";
import ROUTES from "../constants/routes";
import useAuth from "../hooks/useAuth";

function PublicRoute() {
  const location = useLocation();

  const { isAuthenticated, isInitializing, initializeAuth } = useAuth();

  React.useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  if (isInitializing) {
    return <Loader fullScreen label="Checking your session..." />;
  }

  if (isAuthenticated) {
    return <Navigate to={location.state?.from || ROUTES.DASHBOARD} replace />;
  }

  return <Outlet />;
}

export default PublicRoute;
