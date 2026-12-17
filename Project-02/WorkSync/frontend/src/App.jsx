import { useEffect } from "react";

import AppRoutes from "./routes/AppRoutes";
import useAuthStore from "./stores/authStore";

function App() {
  useEffect(() => {
    useAuthStore.getState().initializeAuth();
  }, []);

  return <AppRoutes />;
}

export default App;
