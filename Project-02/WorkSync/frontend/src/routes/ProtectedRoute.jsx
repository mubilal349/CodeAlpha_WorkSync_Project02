import { Navigate, Outlet, useLocation } from "react-router-dom";
import React from "react";

import Loader from "../components/common/Loader";
import useAuth from "../hooks/useAuth";

function ProtectedRoute() {
  const location = useLocation();

  const { isAuthenticated, isInitializing, initializeAuth } = useAuth();

  // Verify an existing session when the protected route loads.
  React.useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  if (isInitializing) {
    return <Loader fullScreen label="Verifying your session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
