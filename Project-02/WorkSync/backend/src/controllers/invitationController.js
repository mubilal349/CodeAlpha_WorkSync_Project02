import invitationService from "../services/invitationService.js";

import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

// Create a workspace invitation.
const createInvitation = asyncHandler(async (req, res) => {
  const { workspaceId } = req.validated.params;
  const { email, role } = req.validated.body;

  const result = await invitationService.createInvitation(
    workspaceId,
    req.user.id,
    { email, role },
  );

  return res
    .status(201)
    .json(
      new ApiResponse(
        201,
        result,
        "Workspace invitation created successfully.",
      ),
    );
});

// Get workspace invitations.
const getWorkspaceInvitations = asyncHandler(async (req, res) => {
  const { workspaceId } = req.validated.params;

  const invitations = await invitationService.getWorkspaceInvitations(
    workspaceId,
    req.user.id,
  );

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        invitations,
        "Workspace invitations retrieved successfully.",
      ),
    );
});

// Accept an invitation.
const acceptInvitation = asyncHandler(async (req, res) => {
  const { token } = req.validated.body;

  const membership = await invitationService.acceptInvitation(
    req.user.id,
    req.user.email,
    token,
  );

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        membership,
        "Workspace invitation accepted successfully.",
      ),
    );
});

// Revoke an invitation.
const revokeInvitation = asyncHandler(async (req, res) => {
  const { workspaceId, invitationId } = req.validated.params;

  await invitationService.revokeInvitation(
    workspaceId,
    invitationId,
    req.user.id,
  );

  return res
    .status(200)
    .json(
      new ApiResponse(200, null, "Workspace invitation revoked successfully."),
    );
});

const invitationController = {
  createInvitation,
  getWorkspaceInvitations,
  acceptInvitation,
  revokeInvitation,
};

export default invitationController;
