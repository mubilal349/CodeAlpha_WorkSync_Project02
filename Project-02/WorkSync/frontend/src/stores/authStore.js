import { create } from "zustand";

import authService from "../services/authService";
import useWorkspaceStore from "./workspaceStore";

const TOKEN_KEY = "worksync-token";
const USER_KEY = "worksync-user";

let initializationPromise = null;

const getStoredUser = () => {
  try {
    const storedUser = localStorage.getItem(USER_KEY);
    return storedUser ? JSON.parse(storedUser) : null;
  } catch {
    localStorage.removeItem(USER_KEY);
    return null;
  }
};

const saveSession = (user, accessToken) => {
  localStorage.setItem(TOKEN_KEY, accessToken);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

const useAuthStore = create((set, get) => ({
  user: getStoredUser(),
  token: localStorage.getItem(TOKEN_KEY),
  isAuthenticated: Boolean(localStorage.getItem(TOKEN_KEY)),
  isLoading: false,
  isInitializing: Boolean(localStorage.getItem(TOKEN_KEY)),
  hasInitialized: false,
  error: null,

  // Register a new account and establish its session.
  register: async (userData) => {
    set({ isLoading: true, error: null });

    try {
      const { user, accessToken } = await authService.register(userData);

      saveSession(user, accessToken);

      set({
        user,
        token: accessToken,
        isAuthenticated: true,
        isLoading: false,
        isInitializing: false,
        hasInitialized: true,
        error: null,
      });

      return user;
    } catch (error) {
      set({
        isLoading: false,
        error: error.message || "Registration failed. Please try again.",
      });

      throw error;
    }
  },

  // Authenticate an existing account.
  login: async (credentials) => {
    set({ isLoading: true, error: null });

    try {
      const { user, accessToken } = await authService.login(credentials);

      saveSession(user, accessToken);

      set({
        user,
        token: accessToken,
        isAuthenticated: true,
        isLoading: false,
        isInitializing: false,
        hasInitialized: true,
        error: null,
      });

      return user;
    } catch (error) {
      set({
        isLoading: false,
        error: error.message || "Login failed. Please try again.",
      });

      throw error;
    }
  },

  // Restore and validate the existing session.
  initializeAuth: () => {
    if (get().hasInitialized) {
      return Promise.resolve(get().user);
    }

    if (initializationPromise) {
      return initializationPromise;
    }

    const token = localStorage.getItem(TOKEN_KEY);

    if (!token) {
      set({
        user: null,
        token: null,
        isAuthenticated: false,
        isInitializing: false,
        hasInitialized: true,
      });

      return Promise.resolve(null);
    }

    initializationPromise = (async () => {
      set({ isInitializing: true, error: null });

      try {
        const user = await authService.getCurrentUser();

        localStorage.setItem(USER_KEY, JSON.stringify(user));

        set({
          user,
          token,
          isAuthenticated: true,
          error: null,
        });

        return user;
      } catch (error) {
        clearSession();
        useWorkspaceStore.getState().clearWorkspaces();

        set({
          user: null,
          token: null,
          isAuthenticated: false,
          error: error.message || "Your session has expired.",
        });

        return null;
      } finally {
        set({
          isInitializing: false,
          hasInitialized: true,
        });

        initializationPromise = null;
      }
    })();

    return initializationPromise;
  },

  // Refresh the current user's profile.
  fetchCurrentUser: async () => {
    try {
      const user = await authService.getCurrentUser();

      localStorage.setItem(USER_KEY, JSON.stringify(user));

      set({ user, error: null });

      return user;
    } catch (error) {
      set({
        error: error.message || "Unable to retrieve your profile.",
      });

      throw error;
    }
  },

  // Synchronize updated user information across the application.
  updateUser: (userData) => {
    const currentUser = get().user;

    const updatedUser = {
      ...currentUser,
      ...userData,
    };

    localStorage.setItem(USER_KEY, JSON.stringify(updatedUser));

    set({
      user: updatedUser,
      error: null,
    });

    return updatedUser;
  },

  // Clear the current session.
  logout: () => {
    clearSession();

    useWorkspaceStore.getState().clearWorkspaces();

    set({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      isInitializing: false,
      hasInitialized: true,
      error: null,
    });
  },

  clearError: () => set({ error: null }),
}));

export default useAuthStore;
