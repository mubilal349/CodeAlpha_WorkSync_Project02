export const NOTIFICATION_TYPES = Object.freeze({
  WORKSPACE_INVITATION: "workspace_invitation",
  WORKSPACE_MEMBER_ADDED: "workspace_member_added",
  WORKSPACE_MEMBER_REMOVED: "workspace_member_removed",
  WORKSPACE_ROLE_UPDATED: "workspace_role_updated",

  PROJECT_CREATED: "project_created",
  PROJECT_MEMBER_ADDED: "project_member_added",
  PROJECT_MEMBER_REMOVED: "project_member_removed",
  PROJECT_ROLE_UPDATED: "project_role_updated",

  TASK_ASSIGNED: "task_assigned",
  TASK_UNASSIGNED: "task_unassigned",
  TASK_UPDATED: "task_updated",
  TASK_MOVED: "task_moved",
  TASK_DUE_SOON: "task_due_soon",
  TASK_OVERDUE: "task_overdue",

  COMMENT_ADDED: "comment_added",
  COMMENT_MENTION: "comment_mention",

  SYSTEM: "system",
});

export const NOTIFICATION_TYPE_VALUES = Object.freeze(
  Object.values(NOTIFICATION_TYPES),
);
