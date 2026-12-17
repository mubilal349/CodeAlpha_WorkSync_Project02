import { create } from "zustand";

import workspaceService from "../services/workspaceService";

const useWorkspaceStore = create((set, get) => ({
  workspaces: [],
  activeWorkspace: null,

  isLoading: false,
  isCreating: false,
  error: null,
  hasLoaded: false,

  // Fetch all workspaces belonging to the authenticated user.
  fetchWorkspaces: async ({ force = false } = {}) => {
    if (get().isLoading) {
      return get().workspaces;
    }

    if (get().hasLoaded && !force) {
      return get().workspaces;
    }

    set({ isLoading: true, error: null });

    try {
      const workspaces = await workspaceService.getWorkspaces();

      const currentActiveWorkspace = get().activeWorkspace;

      const activeWorkspace =
        workspaces.find(
          (workspace) => workspace._id === currentActiveWorkspace?._id,
        ) ||
        workspaces[0] ||
        null;

      set({
        workspaces,
        activeWorkspace,
        isLoading: false,
        hasLoaded: true,
        error: null,
      });

      return workspaces;
    } catch (error) {
      set({
        isLoading: false,
        error: error.message || "Unable to load your workspaces.",
      });

      throw error;
    }
  },

  // Select an existing workspace.
  setActiveWorkspace: (workspace) => {
    if (!workspace) {
      set({ activeWorkspace: null });
      return;
    }

    const exists = get().workspaces.some((item) => item._id === workspace._id);

    if (exists) {
      set({ activeWorkspace: workspace, error: null });
    }
  },

  // Fetch and select a specific workspace.
  fetchWorkspaceById: async (workspaceId) => {
    if (!workspaceId) {
      throw new Error("A workspace ID is required.");
    }

    set({ isLoading: true, error: null });

    try {
      const workspace = await workspaceService.getWorkspaceById(workspaceId);

      set((state) => {
        const exists = state.workspaces.some(
          (item) => item._id === workspace._id,
        );

        return {
          workspaces: exists
            ? state.workspaces.map((item) =>
                item._id === workspace._id ? workspace : item,
              )
            : [...state.workspaces, workspace],
          activeWorkspace: workspace,
          isLoading: false,
          error: null,
        };
      });

      return workspace;
    } catch (error) {
      set({
        isLoading: false,
        error: error.message || "Unable to load this workspace.",
      });

      throw error;
    }
  },

  // Create a workspace and make it active.
  createWorkspace: async (workspaceData) => {
    set({ isCreating: true, error: null });

    try {
      const workspace = await workspaceService.createWorkspace(workspaceData);

      set((state) => ({
        workspaces: [workspace, ...state.workspaces],
        activeWorkspace: workspace,
        isCreating: false,
        hasLoaded: true,
        error: null,
      }));

      return workspace;
    } catch (error) {
      set({
        isCreating: false,
        error: error.message || "Unable to create the workspace.",
      });

      throw error;
    }
  },

  // Clear workspace state when the user logs out.
  clearWorkspaces: () =>
    set({
      workspaces: [],
      activeWorkspace: null,
      isLoading: false,
      isCreating: false,
      error: null,
      hasLoaded: false,
    }),

  clearError: () => set({ error: null }),
}));

export default useWorkspaceStore;
