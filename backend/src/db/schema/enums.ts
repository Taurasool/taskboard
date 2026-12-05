import { pgEnum } from "drizzle-orm/pg-core";
import {
  TASK_ACTIVITY_TYPES,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from "../../domain/task.enums.js";

export const taskPriorityEnum = pgEnum("task_priority", TASK_PRIORITIES);
export const taskStatusEnum = pgEnum("task_status", TASK_STATUSES);
export const taskActivityTypeEnum = pgEnum(
  "task_activity_type",
  TASK_ACTIVITY_TYPES,
);
