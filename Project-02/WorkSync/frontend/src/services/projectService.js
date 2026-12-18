import api from "./api";

const projectService = {
  async getWorkspaceProjects(workspaceId) {
    if (!workspaceId) {
      throw new Error("A workspace ID is required.");
    }

    const response = await api.get(`/projects/workspaces/${workspaceId}`);

    return response.data.data;
  },

  async getProjectById(workspaceId, projectId) {
    if (!workspaceId || !projectId) {
      throw new Error("Workspace and project IDs are required.");
    }

    const response = await api.get(
      `/projects/workspaces/${workspaceId}/${projectId}`,
    );

    return response.data.data;
  },

  async createProject(workspaceId, projectData) {
    if (!workspaceId) {
      throw new Error("A workspace ID is required.");
    }

    const response = await api.post(
      `/projects/workspaces/${workspaceId}`,
      projectData,
    );

    return response.data.data;
  },

  async updateProject(workspaceId, projectId, updateData) {
    if (!workspaceId || !projectId) {
      throw new Error("Workspace and project IDs are required.");
    }

    const response = await api.patch(
      `/projects/workspaces/${workspaceId}/${projectId}`,
      updateData,
    );

    return response.data.data;
  },

  async archiveProject(workspaceId, projectId) {
    if (!workspaceId || !projectId) {
      throw new Error("Workspace and project IDs are required.");
    }

    const response = await api.delete(
      `/projects/workspaces/${workspaceId}/${projectId}`,
    );

    return response.data.data;
  },

  async getProjectMembers(workspaceId, projectId) {
    const response = await api.get(
      `/projects/workspaces/${workspaceId}/${projectId}/members`,
    );

    return response.data.data;
  },

  async addProjectMember(workspaceId, projectId, memberData) {
    const response = await api.post(
      `/projects/workspaces/${workspaceId}/${projectId}/members`,
      memberData,
    );

    return response.data.data;
  },

  async updateProjectMemberRole(workspaceId, projectId, memberId, role) {
    const response = await api.patch(
      `/projects/workspaces/${workspaceId}/${projectId}/members/${memberId}/role`,
      { role },
    );

    return response.data.data;
  },

  async removeProjectMember(workspaceId, projectId, memberId) {
    const response = await api.delete(
      `/projects/workspaces/${workspaceId}/${projectId}/members/${memberId}`,
    );

    return response.data.data;
  },
};

export default projectService;
