import { create } from "zustand";

import workspaceService from "../services/workspaceService";

const ACTIVE_WORKSPACE_KEY = "worksync-active-workspace";

const getStoredActiveWorkspaceId = () =>
  localStorage.getItem(ACTIVE_WORKSPACE_KEY);

const saveActiveWorkspaceId = (workspaceId) => {
  if (workspaceId) {
    localStorage.setItem(ACTIVE_WORKSPACE_KEY, workspaceId);
  } else {
    localStorage.removeItem(ACTIVE_WORKSPACE_KEY);
  }
};

const useWorkspaceStore = create((set, get) => ({
  workspaces: [],
  activeWorkspace: null,

  isLoading: false,
  isCreating: false,
  error: null,
  hasLoaded: false,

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

      const storedWorkspaceId = getStoredActiveWorkspaceId();
      const currentActiveWorkspace = get().activeWorkspace;

      const activeWorkspace =
        workspaces.find((workspace) => workspace._id === storedWorkspaceId) ||
        workspaces.find(
          (workspace) => workspace._id === currentActiveWorkspace?._id,
        ) ||
        workspaces[0] ||
        null;

      saveActiveWorkspaceId(activeWorkspace?._id);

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

  setActiveWorkspace: (workspace) => {
    if (!workspace) {
      saveActiveWorkspaceId(null);
      set({ activeWorkspace: null });
      return;
    }

    const exists = get().workspaces.some((item) => item._id === workspace._id);

    if (exists) {
      saveActiveWorkspaceId(workspace._id);

      set({
        activeWorkspace: workspace,
        error: null,
      });
    }
  },

  fetchWorkspaceById: async (workspaceId) => {
    if (!workspaceId) {
      throw new Error("A workspace ID is required.");
    }

    set({ isLoading: true, error: null });

    try {
      const result = await workspaceService.getWorkspaceById(workspaceId);
      const workspace = result?.workspace || result;

      saveActiveWorkspaceId(workspace._id);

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

  createWorkspace: async (workspaceData) => {
    set({ isCreating: true, error: null });

    try {
      const result = await workspaceService.createWorkspace(workspaceData);
      const workspace = result?.workspace || result;

      saveActiveWorkspaceId(workspace._id);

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

  removeWorkspaceFromState: (workspaceId) => {
    const remainingWorkspaces = get().workspaces.filter(
      (workspace) => workspace._id !== workspaceId,
    );

    const currentActiveWorkspace = get().activeWorkspace;

    const activeWorkspace =
      currentActiveWorkspace?._id === workspaceId
        ? remainingWorkspaces[0] || null
        : remainingWorkspaces.find(
            (workspace) => workspace._id === currentActiveWorkspace?._id,
          ) ||
          remainingWorkspaces[0] ||
          null;

    saveActiveWorkspaceId(activeWorkspace?._id);

    set({
      workspaces: remainingWorkspaces,
      activeWorkspace,
      error: null,
      hasLoaded: true,
    });
  },

  clearWorkspaces: () => {
    saveActiveWorkspaceId(null);

    set({
      workspaces: [],
      activeWorkspace: null,
      isLoading: false,
      isCreating: false,
      error: null,
      hasLoaded: false,
    });
  },

  clearError: () => set({ error: null }),
}));

export default useWorkspaceStore;
