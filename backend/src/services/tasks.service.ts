import { ORPCError } from "@orpc/server";
import type { Task } from "../db/schema/tasks.js";
import type { TaskActivity } from "../db/schema/task-activities.js";
import type {
  AssignTaskInput,
  CreateTaskInput,
  ListTasksInput,
  UpdateTaskInput,
  UpdateTaskStatusInput,
} from "../schemas/task.schemas.js";
import type { TasksRepository, TaskUpdate } from "../repositories/tasks.repository.js";
import type { UsersRepository } from "../repositories/users.repository.js";

export interface TasksService {
  createTask(input: CreateTaskInput): Promise<Task>;
  listTasks(input: ListTasksInput): Promise<Task[]>;
  getTask(id: string): Promise<Task>;
  updateTask(input: UpdateTaskInput): Promise<Task>;
  deleteTask(id: string): Promise<void>;
  updateTaskStatus(input: UpdateTaskStatusInput): Promise<Task>;
  assignTask(input: AssignTaskInput): Promise<Task>;
  getTaskActivities(id: string): Promise<TaskActivity[]>;
  listRecentTaskActivities(limit: number): Promise<RecentTaskActivity[]>;
}

export type RecentTaskActivity = Awaited<
  ReturnType<TasksRepository["recentActivities"]>
>[number];

function notFound(message: string): never {
  throw new ORPCError("NOT_FOUND", { message });
}

async function ensureAssigneeExists(
  usersRepository: UsersRepository,
  assigneeId: string | null | undefined,
): Promise<void> {
  if (assigneeId && !(await usersRepository.findById(assigneeId))) {
    notFound("Assignee not found");
  }
}

export function createTasksService(
  tasksRepository: TasksRepository,
  usersRepository: UsersRepository,
): TasksService {
  async function getTaskOrThrow(id: string): Promise<Task> {
    const task = await tasksRepository.findById(id);
    if (!task) {
      notFound("Task not found");
    }
    return task;
  }

  async function update(
    id: string,
    patch: TaskUpdate,
  ): Promise<Task> {
    const task = await tasksRepository.update(id, patch);
    if (!task) {
      notFound("Task not found");
    }
    return task;
  }

  return {
    async createTask(input) {
      await ensureAssigneeExists(usersRepository, input.assigneeId);
      return tasksRepository.create(input);
    },

    listTasks(input) {
      return tasksRepository.list(input);
    },

    getTask: getTaskOrThrow,

    async updateTask(input) {
      if (input.assigneeId !== undefined) {
        await ensureAssigneeExists(usersRepository, input.assigneeId);
      }

      const patch: TaskUpdate = {};
      if (input.title !== undefined) patch.title = input.title;
      if (input.description !== undefined) patch.description = input.description;
      if (input.status !== undefined) patch.status = input.status;
      if (input.priority !== undefined) patch.priority = input.priority;
      if (input.assigneeId !== undefined) patch.assigneeId = input.assigneeId;
      if (input.dueDate !== undefined) {
        patch.dueDate =
          input.dueDate === null ? null : new Date(input.dueDate);
      }

      return update(input.id, patch);
    },

    async deleteTask(id) {
      if (!(await tasksRepository.delete(id))) {
        notFound("Task not found");
      }
    },

    async updateTaskStatus(input) {
      return update(input.id, { status: input.status });
    },

    async assignTask(input) {
      await ensureAssigneeExists(usersRepository, input.assigneeId);
      return update(input.id, { assigneeId: input.assigneeId });
    },

    async getTaskActivities(id) {
      await getTaskOrThrow(id);
      return tasksRepository.listActivities(id);
    },

    listRecentTaskActivities(limit) {
      return tasksRepository.recentActivities(limit);
    },
  };
}
