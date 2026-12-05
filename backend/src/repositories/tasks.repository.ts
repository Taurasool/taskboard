import {
  and,
  asc,
  desc,
  eq,
  gte,
  ilike,
  lte,
  or,
} from "drizzle-orm";
import type { db } from "../db/index.js";
import { taskActivities } from "../db/schema/task-activities.js";
import { taskActivityTypeEnum } from "../db/schema/enums.js";
import { tasks, type Task } from "../db/schema/tasks.js";
import { users } from "../db/schema/users.js";
import type { CreateTaskInput, ListTasksInput } from "../schemas/task.schemas.js";

type Database = typeof db;

export type TaskActivityType = (typeof taskActivityTypeEnum.enumValues)[number];

export interface TaskActivityEntry {
  type: TaskActivityType;
  details: Record<string, unknown>;
}

export interface TaskUpdate {
  title?: string;
  description?: string | null;
  status?: Task["status"];
  priority?: Task["priority"];
  assigneeId?: string | null;
  dueDate?: Date | null;
}

const activityTypeByField: Record<keyof TaskUpdate, TaskActivityType> = {
  title: "UPDATED",
  description: "UPDATED",
  status: "STATUS_CHANGED",
  priority: "PRIORITY_CHANGED",
  assigneeId: "ASSIGNEE_CHANGED",
  dueDate: "DUE_DATE_CHANGED",
};

export function buildTaskActivityEntries(
  previous: Pick<Task, keyof TaskUpdate>,
  updated: Pick<Task, keyof TaskUpdate>,
  patch: TaskUpdate,
): TaskActivityEntry[] {
  const changesByType = new Map<
    TaskActivityType,
    Record<string, { from: unknown; to: unknown }>
  >();

  for (const key of Object.keys(patch) as Array<keyof TaskUpdate>) {
    const before = previous[key];
    const after = updated[key];
    if (!isSameValue(before, after)) {
      const activityType = activityTypeByField[key];
      const changes = changesByType.get(activityType) ?? {};
      changes[key] = {
        from: before ?? null,
        to: after ?? null,
      };
      changesByType.set(activityType, changes);
    }
  }

  return Array.from(changesByType, ([type, changes]) => ({
    type,
    details: { changes },
  }));
}

export function buildTaskCreationActivityEntries(
  task: Pick<Task, "title" | "assigneeId">,
): TaskActivityEntry[] {
  const entries: TaskActivityEntry[] = [
    { type: "CREATED", details: { title: task.title } },
  ];

  if (task.assigneeId) {
    entries.push({
      type: "ASSIGNEE_CHANGED",
      details: {
        changes: { assigneeId: { from: null, to: task.assigneeId } },
      },
    });
  }

  return entries;
}

function isSameValue(left: unknown, right: unknown): boolean {
  if (left instanceof Date && right instanceof Date) {
    return left.getTime() === right.getTime();
  }

  return left === right;
}

export function createTasksRepository(database: Database) {
  return {
    list(filters: ListTasksInput) {
      const conditions = [];

      if (filters.q) {
        const query = filters.q.replace(/[\\%_]/g, "\\$&");
        const searchCondition = or(
          ilike(tasks.title, `%${query}%`),
          ilike(tasks.description, `%${query}%`),
        );
        if (searchCondition) {
          conditions.push(searchCondition);
        }
      }

      if (filters.status) {
        conditions.push(eq(tasks.status, filters.status));
      }
      if (filters.priority) {
        conditions.push(eq(tasks.priority, filters.priority));
      }
      if (filters.assigneeId) {
        conditions.push(eq(tasks.assigneeId, filters.assigneeId));
      }
      if (filters.dueAfter) {
        conditions.push(gte(tasks.dueDate, new Date(filters.dueAfter)));
      }
      if (filters.dueBefore) {
        conditions.push(lte(tasks.dueDate, new Date(filters.dueBefore)));
      }

      return database
        .select()
        .from(tasks)
        .where(conditions.length ? and(...conditions) : undefined)
        .orderBy(desc(tasks.createdAt), desc(tasks.id))
        .limit(filters.limit)
        .offset(filters.offset);
    },

    async findById(id: string) {
      const [task] = await database
        .select()
        .from(tasks)
        .where(eq(tasks.id, id))
        .limit(1);
      return task;
    },

    create(input: CreateTaskInput) {
      return database.transaction(async (transaction) => {
        const [task] = await transaction
          .insert(tasks)
          .values({
            title: input.title,
            description: input.description ?? null,
            status: input.status ?? "OPEN",
            priority: input.priority ?? "MEDIUM",
            assigneeId: input.assigneeId ?? null,
            dueDate: input.dueDate ? new Date(input.dueDate) : null,
          })
          .returning();

        if (!task) {
          throw new Error("Task insert returned no row");
        }

        for (const activity of buildTaskCreationActivityEntries(task)) {
          await transaction.insert(taskActivities).values({
            taskId: task.id,
            ...activity,
          });
        }

        return task;
      });
    },

    async update(
      id: string,
      patch: TaskUpdate,
    ) {
      return database.transaction(async (transaction) => {
        const [previous] = await transaction
          .select()
          .from(tasks)
          .where(eq(tasks.id, id))
          .limit(1)
          .for("update");

        if (!previous) {
          return undefined;
        }

        const [updated] = await transaction
          .update(tasks)
          .set(patch)
          .where(eq(tasks.id, id))
          .returning();

        if (!updated) {
          return undefined;
        }

        for (const activity of buildTaskActivityEntries(
          previous,
          updated,
          patch,
        )) {
          await transaction.insert(taskActivities).values({
            taskId: updated.id,
            ...activity,
          });
        }

        return updated;
      });
    },

    async delete(id: string) {
      const [deleted] = await database
        .delete(tasks)
        .where(eq(tasks.id, id))
        .returning({ id: tasks.id });
      return deleted !== undefined;
    },

    listActivities(taskId: string) {
      return database
        .select()
        .from(taskActivities)
        .where(eq(taskActivities.taskId, taskId))
        .orderBy(asc(taskActivities.sequence));
    },

    recentActivities(limit: number) {
      return database
        .select({
          id: taskActivities.id,
          taskId: taskActivities.taskId,
          taskTitle: tasks.title,
          actorUserId: taskActivities.actorUserId,
          actorName: users.name,
          type: taskActivities.type,
          details: taskActivities.details,
          createdAt: taskActivities.createdAt,
        })
        .from(taskActivities)
        .innerJoin(tasks, eq(taskActivities.taskId, tasks.id))
        .leftJoin(users, eq(taskActivities.actorUserId, users.id))
        .orderBy(desc(taskActivities.sequence))
        .limit(limit);
    },
  };
}

export type TasksRepository = ReturnType<typeof createTasksRepository>;
