import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  Mail,
  Users,
  RefreshCw,
  UserPlus,
  Shield,
  Clock,
  Trash2,
  X,
  Check,
  Send,
  UserRound,
  Settings,
} from "lucide-react";

import workspaceService from "../../services/workspaceService";
import invitationService from "../../services/invitationService";

import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import EmptyState from "../../components/common/EmptyState";
import Loader from "../../components/common/Loader";
import Modal from "../../components/common/Modal";
import Input from "../../components/common/Input";
import ConfirmDialog from "../../components/common/ConfirmDialog";

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function formatDate(date) {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getErrorMessage(error, fallback) {
  return error.response?.data?.message || error.message || fallback;
}

function WorkspaceDetailsPage() {
  const { workspaceId } = useParams();
  const navigate = useNavigate();

  const [workspace, setWorkspace] = useState(null);
  const [members, setMembers] = useState([]);
  const [invitations, setInvitations] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("member");
  const [inviteError, setInviteError] = useState("");
  const [isInviting, setIsInviting] = useState(false);

  const [confirmAction, setConfirmAction] = useState(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [processingMemberId, setProcessingMemberId] = useState("");

  const membershipRole = workspace?.membershipRole;
  const isOwner = membershipRole === "owner";
  const isAdmin = membershipRole === "admin";
  const canManageWorkspace = isOwner || isAdmin;

  useEffect(() => {
    let isMounted = true;

    const fetchDetails = async () => {
      setIsLoading(true);
      setError("");
      setFeedback(null);

      try {
        const [workspaceResult, membersResult] = await Promise.all([
          workspaceService.getWorkspaceById(workspaceId),
          workspaceService.getWorkspaceMembers(workspaceId),
        ]);

        if (!isMounted) return;

        const workspaceData = workspaceResult?.workspace || workspaceResult;

        const memberList = Array.isArray(membersResult)
          ? membersResult
          : membersResult?.members || [];

        setWorkspace(workspaceData);
        setMembers(memberList);

        const role = workspaceData?.membershipRole;

        if (role === "owner" || role === "admin") {
          try {
            const invitationResult =
              await invitationService.getWorkspaceInvitations(workspaceId);

            if (!isMounted) return;

            const invitationList = Array.isArray(invitationResult)
              ? invitationResult
              : invitationResult?.invitations || [];

            setInvitations(invitationList);
          } catch (invitationError) {
            if (!isMounted) return;

            setInvitations([]);
            setFeedback({
              type: "error",
              message: getErrorMessage(
                invitationError,
                "Unable to load pending invitations.",
              ),
            });
          }
        } else {
          setInvitations([]);
        }
      } catch (requestError) {
        if (!isMounted) return;

        setError(
          getErrorMessage(
            requestError,
            "Unable to load workspace details. Please try again.",
          ),
        );
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchDetails();

    return () => {
      isMounted = false;
    };
  }, [workspaceId, refreshKey]);

  const refreshWorkspace = () => {
    setRefreshKey((current) => current + 1);
  };

  const closeInviteModal = () => {
    if (isInviting) return;

    setIsInviteModalOpen(false);
    setInviteEmail("");
    setInviteRole("member");
    setInviteError("");
  };

  const handleCreateInvitation = async (event) => {
    event.preventDefault();

    const normalizedEmail = inviteEmail.trim().toLowerCase();

    if (!normalizedEmail) {
      setInviteError("Please enter an email address.");
      return;
    }

    setIsInviting(true);
    setInviteError("");
    setFeedback(null);

    try {
      const result = await invitationService.createInvitation(workspaceId, {
        email: normalizedEmail,
        role: isOwner ? inviteRole : "member",
      });

      const invitation = result?.invitation;

      if (invitation) {
        setInvitations((current) => [
          invitation,
          ...current.filter((item) => item._id !== invitation._id),
        ]);
      } else {
        const updatedInvitations =
          await invitationService.getWorkspaceInvitations(workspaceId);

        setInvitations(
          Array.isArray(updatedInvitations)
            ? updatedInvitations
            : updatedInvitations?.invitations || [],
        );
      }

      setFeedback({
        type: "success",
        message:
          result?.emailSent === false
            ? "Invitation created, but the email could not be sent."
            : "Invitation created successfully.",
      });

      setIsInviteModalOpen(false);
      setInviteEmail("");
      setInviteRole("member");
      setInviteError("");
    } catch (requestError) {
      setInviteError(
        getErrorMessage(
          requestError,
          "Unable to create invitation. Please try again.",
        ),
      );
    } finally {
      setIsInviting(false);
    }
  };

  const handleRoleChange = async (memberId, newRole) => {
    setProcessingMemberId(memberId);
    setFeedback(null);

    try {
      await workspaceService.updateWorkspaceMemberRole(
        workspaceId,
        memberId,
        newRole,
      );

      setFeedback({
        type: "success",
        message: "Member role updated successfully.",
      });

      refreshWorkspace();
    } catch (requestError) {
      setFeedback({
        type: "error",
        message: getErrorMessage(requestError, "Unable to update member role."),
      });
    } finally {
      setProcessingMemberId("");
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;

    setIsConfirming(true);
    setFeedback(null);

    try {
      if (confirmAction.type === "remove-member") {
        await workspaceService.removeWorkspaceMember(
          workspaceId,
          confirmAction.id,
        );

        setMembers((current) =>
          current.filter((member) => member._id !== confirmAction.id),
        );

        setFeedback({
          type: "success",
          message: "Workspace member removed successfully.",
        });
      }

      if (confirmAction.type === "revoke-invitation") {
        await invitationService.revokeInvitation(workspaceId, confirmAction.id);

        setInvitations((current) =>
          current.filter((invitation) => invitation._id !== confirmAction.id),
        );

        setFeedback({
          type: "success",
          message: "Invitation revoked successfully.",
        });
      }

      setConfirmAction(null);
    } catch (requestError) {
      setFeedback({
        type: "error",
        message: getErrorMessage(
          requestError,
          "Unable to complete this action. Please try again.",
        ),
      });
    } finally {
      setIsConfirming(false);
    }
  };

  if (isLoading) {
    return <Loader label="Loading workspace details..." />;
  }

  if (error) {
    return (
      <div className="space-y-5">
        <Button variant="ghost" onClick={() => navigate("/workspaces")}>
          <ArrowLeft size={17} />
          Back to workspaces
        </Button>

        <Card>
          <div className="py-6 text-center">
            <p className="text-sm text-danger">{error}</p>

            <Button className="mt-4" onClick={refreshWorkspace}>
              <RefreshCw size={16} />
              Try again
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (!workspace) {
    return (
      <EmptyState
        icon={Building2}
        title="Workspace not found"
        description="This workspace may no longer be available."
        actionLabel="Back to workspaces"
        onAction={() => navigate("/workspaces")}
      />
    );
  }

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate("/workspaces")}
        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft size={17} />
        Back to workspaces
      </button>

      {/* Workspace header */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Building2 size={27} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Workspace
              </p>

              <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold capitalize text-muted-foreground">
                {membershipRole || "Member"}
              </span>
            </div>

            <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
              {workspace.name || "Untitled workspace"}
            </h1>

            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {workspace.description || "No workspace description provided."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={() => navigate(`/workspaces/${workspaceId}/settings`)}
            >
              <Settings size={17} />
              Settings
            </Button>

            {canManageWorkspace && (
              <Button onClick={() => setIsInviteModalOpen(true)}>
                <UserPlus size={17} />
                Invite member
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Feedback */}
      {feedback && (
        <div
          role="status"
          className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
            feedback.type === "success"
              ? "border-success/30 bg-success/10 text-success"
              : "border-danger/30 bg-danger/10 text-danger"
          }`}
        >
          {feedback.type === "success" ? (
            <Check size={18} className="mt-0.5 shrink-0" />
          ) : (
            <X size={18} className="mt-0.5 shrink-0" />
          )}

          <p className="flex-1">{feedback.message}</p>

          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="shrink-0 opacity-70 transition-opacity hover:opacity-100"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Workspace members */}
      <Card
        title="Workspace members"
        description="People who currently have access to this workspace."
        action={
          <div className="flex items-center gap-2 rounded-xl bg-muted px-3 py-2 text-sm font-semibold text-foreground">
            <Users size={16} />
            {members.length}
          </div>
        }
      >
        {members.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No members found"
            description="There are currently no active members in this workspace."
          />
        ) : (
          <div className="divide-y divide-border">
            {members.map((member) => {
              const user = member.user || {};
              const name = user.name || user.fullName || "Unknown user";
              const email = user.email || "No email available";
              const avatar = user.avatar || user.avatarUrl;

              const isTargetOwner = member.role === "owner";
              const isTargetAdmin = member.role === "admin";
              const isRegularMember = member.role === "member";

              const canChangeRole = isOwner && !isTargetOwner;

              const canRemoveMember =
                canManageWorkspace &&
                !isTargetOwner &&
                (isOwner || isRegularMember);

              return (
                <div
                  key={member._id}
                  className="flex flex-col gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {avatar ? (
                      <img
                        src={avatar}
                        alt={name}
                        className="size-11 shrink-0 rounded-full border border-border object-cover"
                      />
                    ) : (
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                        {getInitials(name) || "U"}
                      </div>
                    )}

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {name}
                      </p>

                      <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                        <Mail size={13} />
                        {email}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    {canChangeRole ? (
                      <label className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-muted-foreground">
                        <Shield size={14} />

                        <select
                          value={member.role}
                          disabled={processingMemberId === member._id}
                          onChange={(event) =>
                            handleRoleChange(member._id, event.target.value)
                          }
                          aria-label={`Change role for ${name}`}
                          className="max-w-28 bg-transparent text-sm font-semibold capitalize text-foreground outline-none disabled:opacity-50"
                        >
                          <option value="member">Member</option>
                          <option value="admin">Admin</option>
                        </select>
                      </label>
                    ) : (
                      <span className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-semibold capitalize text-muted-foreground">
                        {isTargetOwner ? (
                          <Shield size={13} />
                        ) : (
                          <UserRound size={13} />
                        )}
                        {member.role || "Member"}
                      </span>
                    )}

                    {canRemoveMember && (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={processingMemberId === member._id}
                        onClick={() =>
                          setConfirmAction({
                            type: "remove-member",
                            id: member._id,
                            label: name,
                          })
                        }
                        className="text-danger hover:bg-danger/10 hover:text-danger"
                      >
                        <Trash2 size={15} />
                        Remove
                      </Button>
                    )}

                    {isTargetAdmin && isAdmin && (
                      <span className="text-xs text-muted-foreground">
                        Admin account
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Pending invitations */}
      {canManageWorkspace && (
        <Card
          title="Pending invitations"
          description="People invited to join this workspace who have not accepted yet."
          action={
            <div className="flex items-center gap-2 rounded-xl bg-muted px-3 py-2 text-sm font-semibold text-foreground">
              <Mail size={16} />
              {invitations.length}
            </div>
          }
        >
          {invitations.length === 0 ? (
            <EmptyState
              icon={Send}
              title="No pending invitations"
              description="Invitations you send will appear here until they are accepted or expire."
              actionLabel="Invite someone"
              onAction={() => setIsInviteModalOpen(true)}
            />
          ) : (
            <div className="divide-y divide-border">
              {invitations.map((invitation) => {
                const invitedBy =
                  invitation.invitedBy?.name ||
                  invitation.invitedBy?.email ||
                  "Workspace administrator";

                return (
                  <div
                    key={invitation._id}
                    className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Mail size={18} />
                      </div>

                      <div className="min-w-0">
                        <p className="break-all text-sm font-semibold text-foreground">
                          {invitation.email}
                        </p>

                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          <span className="capitalize">
                            {invitation.role || "Member"}
                          </span>

                          <span className="flex items-center gap-1">
                            <Clock size={12} />
                            Expires {formatDate(invitation.expiresAt)}
                          </span>
                        </div>

                        <p className="mt-1 text-xs text-muted-foreground">
                          Invited by {invitedBy}
                        </p>
                      </div>
                    </div>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setConfirmAction({
                          type: "revoke-invitation",
                          id: invitation._id,
                          label: invitation.email,
                        })
                      }
                      className="w-fit text-danger hover:bg-danger/10 hover:text-danger"
                    >
                      <X size={15} />
                      Revoke
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* Invite modal */}
      <Modal
        isOpen={isInviteModalOpen}
        onClose={closeInviteModal}
        title="Invite a workspace member"
        description="Send an invitation to someone so they can join this workspace."
        size="md"
      >
        <form onSubmit={handleCreateInvitation} className="space-y-5">
          <Input
            label="Email address"
            type="email"
            placeholder="colleague@example.com"
            value={inviteEmail}
            onChange={(event) => setInviteEmail(event.target.value)}
            required
            disabled={isInviting}
          />

          {isOwner && (
            <div className="space-y-2">
              <label
                htmlFor="invitation-role"
                className="text-sm font-medium text-foreground"
              >
                Workspace role
              </label>

              <select
                id="invitation-role"
                value={inviteRole}
                onChange={(event) => setInviteRole(event.target.value)}
                disabled={isInviting}
                className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>

              <p className="text-xs text-muted-foreground">
                Admins can help manage workspace members and invitations.
              </p>
            </div>
          )}

          {isAdmin && (
            <div className="rounded-xl border border-border bg-muted/50 p-3 text-sm text-muted-foreground">
              New invitations from admins are assigned the Member role.
            </div>
          )}

          {inviteError && (
            <p role="alert" className="text-sm text-danger">
              {inviteError}
            </p>
          )}

          <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={closeInviteModal}
              disabled={isInviting}
            >
              Cancel
            </Button>

            <Button type="submit" loading={isInviting}>
              <Send size={16} />
              Send invitation
            </Button>
          </div>
        </form>
      </Modal>

      {/* Destructive action confirmation */}
      <ConfirmDialog
        isOpen={Boolean(confirmAction)}
        onClose={() => {
          if (!isConfirming) setConfirmAction(null);
        }}
        onConfirm={handleConfirmAction}
        loading={isConfirming}
        title={
          confirmAction?.type === "remove-member"
            ? "Remove workspace member?"
            : "Revoke invitation?"
        }
        description={
          confirmAction?.type === "remove-member"
            ? `Are you sure you want to remove ${confirmAction?.label} from this workspace? They will lose access to its resources.`
            : `Are you sure you want to revoke the invitation sent to ${confirmAction?.label}? They will no longer be able to use this invitation.`
        }
        confirmLabel={
          confirmAction?.type === "remove-member"
            ? "Remove member"
            : "Revoke invitation"
        }
      />
    </div>
  );
}

export default WorkspaceDetailsPage;
