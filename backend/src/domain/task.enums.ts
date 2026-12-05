export const TASK_PRIORITIES = [
  "LOW",
  "MEDIUM",
  "HIGH",
  "CRITICAL",
] as const;

export const TASK_STATUSES = [
  "OPEN",
  "IN_PROGRESS",
  "BLOCKED",
  "COMPLETED",
] as const;

export const TASK_ACTIVITY_TYPES = [
  "CREATED",
  "UPDATED",
  "STATUS_CHANGED",
  "PRIORITY_CHANGED",
  "ASSIGNEE_CHANGED",
  "DUE_DATE_CHANGED",
] as const;
