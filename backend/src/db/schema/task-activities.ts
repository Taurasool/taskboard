import { relations } from "drizzle-orm";
import {
  bigserial,
  index,
  jsonb,
  pgTable,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { taskActivityTypeEnum } from "./enums.js";
import { tasks } from "./tasks.js";
import { users } from "./users.js";

export const taskActivities = pgTable(
  "task_activities",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sequence: bigserial("sequence", { mode: "number" }).notNull(),
    taskId: uuid("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    actorUserId: uuid("actor_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    type: taskActivityTypeEnum("type").notNull(),
    details: jsonb("details")
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("task_activities_task_sequence_idx").on(
      table.taskId,
      table.sequence,
    ),
    index("task_activities_actor_user_id_idx").on(table.actorUserId),
  ],
);

export const taskActivitiesRelations = relations(
  taskActivities,
  ({ one }) => ({
    task: one(tasks, {
      fields: [taskActivities.taskId],
      references: [tasks.id],
    }),
    actor: one(users, {
      fields: [taskActivities.actorUserId],
      references: [users.id],
    }),
  }),
);

export type TaskActivity = typeof taskActivities.$inferSelect;
export type NewTaskActivity = typeof taskActivities.$inferInsert;
