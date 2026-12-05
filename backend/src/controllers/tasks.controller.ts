import type { Task } from "../db/schema/tasks.js";
import type { TaskActivity } from "../db/schema/task-activities.js";
import type {
  AssignTaskInput,
  CreateTaskInput,
  ListTasksInput,
  UpdateTaskInput,
  UpdateTaskStatusInput,
} from "../schemas/task.schemas.js";
import type { TasksService } from "../services/tasks.service.js";
import type { z } from "zod";
import type {
  recentTaskActivityResponseSchema,
  taskActivityResponseSchema,
  taskResponseSchema,
} from "../schemas/task.schemas.js";

type TaskResponse = z.infer<typeof taskResponseSchema>;
type TaskActivityResponse = z.infer<typeof taskActivityResponseSchema>;
type RecentTaskActivityResponse = z.infer<
  typeof recentTaskActivityResponseSchema
>;

function toTaskResponse(task: Task): TaskResponse {
  return {
    ...task,
    dueDate: task.dueDate?.toISOString() ?? null,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}

function toActivityResponse(activity: TaskActivity): TaskActivityResponse {
  return {
    id: activity.id,
    taskId: activity.taskId,
    actorUserId: activity.actorUserId,
    type: activity.type,
    details: activity.details,
    createdAt: activity.createdAt.toISOString(),
  };
}

export function createTasksController(service: TasksService) {
  return {
    async create(input: CreateTaskInput) {
      return toTaskResponse(await service.createTask(input));
    },
    async list(input: ListTasksInput) {
      return (await service.listTasks(input)).map(toTaskResponse);
    },
    async get(input: { id: string }) {
      return toTaskResponse(await service.getTask(input.id));
    },
    async update(input: UpdateTaskInput) {
      return toTaskResponse(await service.updateTask(input));
    },
    async delete(input: { id: string }) {
      await service.deleteTask(input.id);
    },
    async updateStatus(input: UpdateTaskStatusInput) {
      return toTaskResponse(await service.updateTaskStatus(input));
    },
    async assign(input: AssignTaskInput) {
      return toTaskResponse(await service.assignTask(input));
    },
    async activities(input: { id: string }) {
      return (await service.getTaskActivities(input.id)).map(toActivityResponse);
    },
    async recentActivities(input: { limit: number }) {
      return (await service.listRecentTaskActivities(input.limit)).map(
        (activity): RecentTaskActivityResponse => ({
          ...activity,
          createdAt: activity.createdAt.toISOString(),
        }),
      );
    },
  };
}

export type TasksController = ReturnType<typeof createTasksController>;
