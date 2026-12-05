import { z } from "zod";
import {
  TASK_ACTIVITY_TYPES,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from "../domain/task.enums.js";

const uuidSchema = z.string().uuid();
const isoDateTimeSchema = z.iso.datetime({ offset: true });

export const taskPrioritySchema = z.enum(TASK_PRIORITIES);
export const taskStatusSchema = z.enum(TASK_STATUSES);

export const taskResponseSchema = z.object({
  id: uuidSchema,
  title: z.string(),
  description: z.string().nullable(),
  status: taskStatusSchema,
  priority: taskPrioritySchema,
  assigneeId: uuidSchema.nullable(),
  dueDate: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const createTaskInputSchema = z
  .object({
    title: z.string().trim().min(1).max(255),
    description: z.string().max(10000).nullable().optional(),
    status: taskStatusSchema.optional(),
    priority: taskPrioritySchema.optional(),
    assigneeId: uuidSchema.nullable().optional(),
    dueDate: isoDateTimeSchema.nullable().optional(),
  })
  .strict();

export const listTasksInputSchema = z
  .object({
    q: z.string().trim().min(1).max(255).optional(),
    status: taskStatusSchema.optional(),
    priority: taskPrioritySchema.optional(),
    assigneeId: uuidSchema.optional(),
    dueAfter: isoDateTimeSchema.optional(),
    dueBefore: isoDateTimeSchema.optional(),
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().nonnegative().default(0),
  })
  .strict();

export const taskIdInputSchema = z.object({ id: uuidSchema }).strict();

export const updateTaskInputSchema = z
  .object({
    id: uuidSchema,
    title: z.string().trim().min(1).max(255).optional(),
    description: z.string().max(10000).nullable().optional(),
    status: taskStatusSchema.optional(),
    priority: taskPrioritySchema.optional(),
    assigneeId: uuidSchema.nullable().optional(),
    dueDate: isoDateTimeSchema.nullable().optional(),
  })
  .strict()
  .refine((input) => Object.keys(input).some((key) => key !== "id"), {
    message: "At least one task field must be provided",
  });

export const updateTaskStatusInputSchema = z
  .object({
    id: uuidSchema,
    status: taskStatusSchema,
  })
  .strict();

export const assignTaskInputSchema = z
  .object({
    id: uuidSchema,
    assigneeId: uuidSchema.nullable(),
  })
  .strict();

export const taskActivityResponseSchema = z.object({
  id: uuidSchema,
  taskId: uuidSchema,
  actorUserId: uuidSchema.nullable(),
  type: z.enum(TASK_ACTIVITY_TYPES),
  details: z.record(z.string(), z.unknown()),
  createdAt: z.string().datetime(),
});

export const recentTaskActivitiesInputSchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(50).default(8),
  })
  .strict();

export const recentTaskActivityResponseSchema =
  taskActivityResponseSchema.extend({
    taskTitle: z.string(),
    actorName: z.string().nullable(),
  });

export type CreateTaskInput = z.infer<typeof createTaskInputSchema>;
export type ListTasksInput = z.infer<typeof listTasksInputSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskInputSchema>;
export type UpdateTaskStatusInput = z.infer<
  typeof updateTaskStatusInputSchema
>;
export type AssignTaskInput = z.infer<typeof assignTaskInputSchema>;
