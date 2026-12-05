import { oc } from "@orpc/contract";
import { z } from "zod";
import {
  assignTaskInputSchema,
  createTaskInputSchema,
  listTasksInputSchema,
  taskActivityResponseSchema,
  taskIdInputSchema,
  taskResponseSchema,
  updateTaskInputSchema,
  updateTaskStatusInputSchema,
} from "../schemas/task.schemas.js";

export const tasksContract = oc.router({
  create: oc
    .route({
      method: "POST",
      path: "/tasks",
      successStatus: 201,
      summary: "Create a task",
      tags: ["Tasks"],
    })
    .input(createTaskInputSchema)
    .output(taskResponseSchema),
  list: oc
    .route({
      method: "GET",
      path: "/tasks",
      summary: "Search and filter tasks",
      tags: ["Tasks"],
    })
    .input(listTasksInputSchema)
    .output(z.array(taskResponseSchema)),
  get: oc
    .route({
      method: "GET",
      path: "/tasks/{id}",
      summary: "Get a task",
      tags: ["Tasks"],
    })
    .input(taskIdInputSchema)
    .output(taskResponseSchema),
  update: oc
    .route({
      method: "PATCH",
      path: "/tasks/{id}",
      summary: "Update a task",
      tags: ["Tasks"],
    })
    .input(updateTaskInputSchema)
    .output(taskResponseSchema),
  delete: oc
    .route({
      method: "DELETE",
      path: "/tasks/{id}",
      successStatus: 204,
      summary: "Delete a task",
      tags: ["Tasks"],
    })
    .input(taskIdInputSchema)
    .output(z.void()),
  updateStatus: oc
    .route({
      method: "PATCH",
      path: "/tasks/{id}/status",
      summary: "Update task status",
      tags: ["Tasks"],
    })
    .input(updateTaskStatusInputSchema)
    .output(taskResponseSchema),
  assign: oc
    .route({
      method: "PATCH",
      path: "/tasks/{id}/assignee",
      summary: "Assign or unassign a task",
      tags: ["Tasks"],
    })
    .input(assignTaskInputSchema)
    .output(taskResponseSchema),
  activities: oc
    .route({
      method: "GET",
      path: "/tasks/{id}/activities",
      summary: "Get task activity history",
      tags: ["Tasks"],
    })
    .input(taskIdInputSchema)
    .output(z.array(taskActivityResponseSchema)),
});
