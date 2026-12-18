import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  UserPlus,
  RefreshCw,
  ShieldCheck,
  Crown,
  UserRound,
  Trash2,
  LoaderCircle,
} from "lucide-react";

import projectService from "../../services/projectService";
import workspaceService from "../../services/workspaceService";
import useAuth from "../../hooks/useAuth";

import Button from "../common/Button";
import Card from "../common/Card";
import ConfirmDialog from "../common/ConfirmDialog";

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong. Please try again."
  );
}

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function getMemberUserId(member) {
  return member?.user?._id || member?.user || "";
}

function getProjectManagerId(project) {
  return project?.manager?._id || project?.manager || "";
}

function getRoleLabel(role) {
  switch (role) {
    case "manager":
      return "Manager";
    case "contributor":
      return "Contributor";
    case "viewer":
      return "Viewer";
    default:
      return role || "Member";
  }
}

function getRoleIcon(role) {
  if (role === "manager") return Crown;
  if (role === "viewer") return UserRound;
  return ShieldCheck;
}

function MemberAvatar({ user }) {
  return (
    <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-sm font-semibold text-primary">
      {user?.avatar ? (
        <img
          src={user.avatar}
          alt={user.name || "Member"}
          className="size-full object-cover"
        />
      ) : (
        getInitials(user?.name || user?.email || "M")
      )}
    </div>
  );
}

function ProjectMembers({ workspaceId, projectId, project, workspaceRole }) {
  const { user } = useAuth();

  const [members, setMembers] = useState([]);
  const [workspaceMembers, setWorkspaceMembers] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedRole, setSelectedRole] = useState("contributor");

  const [memberToRemove, setMemberToRemove] = useState(null);
  const [isRemoving, setIsRemoving] = useState(false);

  const [updatingMemberId, setUpdatingMemberId] = useState("");

  const isWorkspaceAdmin = ["owner", "admin"].includes(workspaceRole);

  const currentUserId = user?._id || user?.id || "";
  const projectManagerId = getProjectManagerId(project);

  const currentProjectMembership = members.find(
    (member) => getMemberUserId(member) === currentUserId,
  );

  const canManageMembers =
    isWorkspaceAdmin || currentProjectMembership?.role === "manager";

  const availableMembers = useMemo(() => {
    const existingIds = new Set(members.map(getMemberUserId));

    return workspaceMembers.filter((member) => {
      const userId = getMemberUserId(member);
      return userId && !existingIds.has(userId);
    });
  }, [members, workspaceMembers]);

  const loadMembers = useCallback(
    async ({ showRefresh = false } = {}) => {
      if (!workspaceId || !projectId) return;

      if (showRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      setError("");

      try {
        const [projectResult, workspaceResult] = await Promise.all([
          projectService.getProjectMembers(workspaceId, projectId),
          workspaceService.getWorkspaceMembers(workspaceId),
        ]);

        setMembers(
          Array.isArray(projectResult)
            ? projectResult
            : projectResult?.members || [],
        );

        setWorkspaceMembers(
          Array.isArray(workspaceResult)
            ? workspaceResult
            : workspaceResult?.members || [],
        );
      } catch (requestError) {
        setError(getErrorMessage(requestError));
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [workspaceId, projectId],
  );

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  const handleAddMember = async (event) => {
    event.preventDefault();

    if (!selectedUserId || isAdding || !canManageMembers) return;

    setIsAdding(true);
    setError("");
    setSuccess("");

    try {
      await projectService.addProjectMember(workspaceId, projectId, {
        userId: selectedUserId,
        role: selectedRole,
      });

      setSelectedUserId("");
      setSelectedRole("contributor");
      setSuccess("Member added to the project successfully.");

      await loadMembers({ showRefresh: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsAdding(false);
    }
  };

  const handleRoleChange = async (member, newRole) => {
    if (
      !newRole ||
      newRole === member.role ||
      updatingMemberId ||
      !canManageMembers
    ) {
      return;
    }

    setUpdatingMemberId(member._id);
    setError("");
    setSuccess("");

    try {
      await projectService.updateProjectMemberRole(
        workspaceId,
        projectId,
        member._id,
        newRole,
      );

      setSuccess("Member role updated successfully.");
      await loadMembers({ showRefresh: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setUpdatingMemberId("");
    }
  };

  const handleRemoveMember = async () => {
    if (!memberToRemove || isRemoving) return;

    setIsRemoving(true);
    setError("");
    setSuccess("");

    try {
      await projectService.removeProjectMember(
        workspaceId,
        projectId,
        memberToRemove._id,
      );

      setMemberToRemove(null);
      setSuccess("Member removed from the project.");
      await loadMembers({ showRefresh: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsRemoving(false);
    }
  };

  const closeRemoveDialog = () => {
    if (!isRemoving) setMemberToRemove(null);
  };

  return (
    <>
      <Card
        padding="lg"
        title="Project members"
        description="Manage the people collaborating on this project."
        action={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => loadMembers({ showRefresh: true })}
            disabled={isLoading || isRefreshing}
          >
            <RefreshCw
              size={14}
              className={isRefreshing ? "animate-spin" : ""}
            />
            Refresh
          </Button>
        }
      >
        <div className="space-y-5">
          {error && (
            <div
              className="rounded-xl border border-danger/20 bg-danger/5 px-4 py-3 text-sm text-danger"
              role="alert"
            >
              {error}
            </div>
          )}

          {success && (
            <div
              className="rounded-xl border border-success/20 bg-success/5 px-4 py-3 text-sm text-success"
              role="status"
            >
              {success}
            </div>
          )}

          {canManageMembers && (
            <form
              onSubmit={handleAddMember}
              className="rounded-xl border border-border bg-muted/30 p-4"
            >
              <div className="mb-3 flex items-center gap-2">
                <UserPlus size={17} className="text-primary" />
                <h3 className="text-sm font-semibold text-foreground">
                  Add workspace member
                </h3>
              </div>

              {availableMembers.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  All active workspace members are already assigned to this
                  project.
                </p>
              ) : (
                <div className="flex flex-col gap-3 sm:flex-row">
                  <select
                    value={selectedUserId}
                    onChange={(event) => setSelectedUserId(event.target.value)}
                    required
                    className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="">Select a workspace member</option>
                    {availableMembers.map((member) => {
                      const memberUser = member.user;

                      return (
                        <option
                          key={getMemberUserId(member)}
                          value={getMemberUserId(member)}
                        >
                          {memberUser?.name || memberUser?.email || "Member"}
                          {memberUser?.email && memberUser?.name
                            ? ` (${memberUser.email})`
                            : ""}
                        </option>
                      );
                    })}
                  </select>

                  <select
                    value={selectedRole}
                    onChange={(event) => setSelectedRole(event.target.value)}
                    className="rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    aria-label="New member role"
                  >
                    {isWorkspaceAdmin && (
                      <option value="manager">Manager</option>
                    )}
                    <option value="contributor">Contributor</option>
                    <option value="viewer">Viewer</option>
                  </select>

                  <Button
                    type="submit"
                    size="sm"
                    disabled={!selectedUserId || isAdding}
                    loading={isAdding}
                  >
                    <UserPlus size={15} />
                    Add member
                  </Button>
                </div>
              )}
            </form>
          )}

          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
              <LoaderCircle size={18} className="animate-spin" />
              Loading project members...
            </div>
          ) : members.length === 0 ? (
            <div className="py-8 text-center">
              <Users size={28} className="mx-auto text-muted-foreground" />
              <p className="mt-3 text-sm font-medium text-foreground">
                No project members found
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Add workspace members to start collaborating.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {members.map((member) => {
                const memberUser = member.user || {};
                const isPrimaryManager =
                  getMemberUserId(member) === projectManagerId;

                const isManager = member.role === "manager";

                const canEditThisMember =
                  canManageMembers &&
                  !isPrimaryManager &&
                  (!isManager || isWorkspaceAdmin);

                const RoleIcon = getRoleIcon(member.role);

                return (
                  <div
                    key={member._id}
                    className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <MemberAvatar user={memberUser} />

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {memberUser.name || "Unnamed member"}
                          </p>

                          {isPrimaryManager && (
                            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                              Project owner
                            </span>
                          )}
                        </div>

                        <p className="truncate text-xs text-muted-foreground">
                          {memberUser.email || "No email available"}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      {canEditThisMember ? (
                        <select
                          value={member.role}
                          onChange={(event) =>
                            handleRoleChange(member, event.target.value)
                          }
                          disabled={updatingMemberId === member._id}
                          aria-label={`Change role for ${memberUser.name || "member"}`}
                          className="min-w-32 rounded-lg border border-border bg-background px-2.5 py-2 text-xs font-medium text-foreground outline-none focus:border-primary disabled:opacity-50"
                        >
                          {isWorkspaceAdmin && (
                            <option value="manager">Manager</option>
                          )}
                          <option value="contributor">Contributor</option>
                          <option value="viewer">Viewer</option>
                        </select>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-muted px-3 py-2 text-xs font-medium text-muted-foreground">
                          <RoleIcon size={14} />
                          {getRoleLabel(member.role)}
                        </span>
                      )}

                      {canEditThisMember && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="text-danger hover:bg-danger/10"
                          onClick={() => setMemberToRemove(member)}
                          disabled={Boolean(updatingMemberId)}
                          aria-label={`Remove ${memberUser.name || "member"}`}
                        >
                          <Trash2 size={16} />
                        </Button>
                      )}

                      {updatingMemberId === member._id && (
                        <LoaderCircle
                          size={16}
                          className="animate-spin text-muted-foreground"
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="border-t border-border pt-4">
            <p className="text-xs text-muted-foreground">
              {members.length} {members.length === 1 ? "member" : "members"} in
              this project
            </p>
          </div>
        </div>
      </Card>

      <ConfirmDialog
        isOpen={Boolean(memberToRemove)}
        onClose={closeRemoveDialog}
        onConfirm={handleRemoveMember}
        loading={isRemoving}
        title="Remove project member"
        description={`Are you sure you want to remove ${memberToRemove?.user?.name || "this member"} from this project? They will no longer have project membership access.`}
        confirmLabel="Remove member"
      />
    </>
  );
}

export default ProjectMembers;
