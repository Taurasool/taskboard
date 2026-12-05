import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { ORPCError } from "@orpc/server";
import type { z } from "zod";
import { createApp } from "../src/app.js";
import {
  buildTaskActivityEntries,
  buildTaskCreationActivityEntries,
} from "../src/repositories/tasks.repository.js";
import type { Task } from "../src/db/schema/tasks.js";
import type { ApiControllers } from "../src/orpc/router.js";
import { createApiRouter } from "../src/orpc/router.js";
import type { taskResponseSchema } from "../src/schemas/task.schemas.js";

const taskId = "b87649a6-5963-4dcc-a858-e79b6a925101";
const userId = "08f5065e-2fe2-4e16-a4cc-bb8a344dd856";
const activityId = "21e82b18-2ee6-4968-9dd5-11ceff97fd32";
const createdAt = "2026-01-01T10:00:00.000Z";
const updatedAt = "2026-01-02T10:00:00.000Z";
type ApiTask = z.infer<typeof taskResponseSchema>;

let task: ApiTask = {
  id: taskId,
  title: "Initial task",
  description: null as string | null,
  status: "OPEN" as const,
  priority: "MEDIUM" as const,
  assigneeId: null as string | null,
  dueDate: null as string | null,
  createdAt,
  updatedAt,
};

const user = {
  id: userId,
  name: "Test User",
  email: "test@example.com",
  createdAt,
  updatedAt,
};

const activity = {
  id: activityId,
  taskId,
  actorUserId: null,
  type: "CREATED" as const,
  details: { title: "Initial task" },
  createdAt,
};

test("creating an assigned task records creation and initial assignment activity", () => {
  assert.deepEqual(
    buildTaskCreationActivityEntries({
      title: "Assigned task",
      assigneeId: userId,
    }),
    [
      { type: "CREATED", details: { title: "Assigned task" } },
      {
        type: "ASSIGNEE_CHANGED",
        details: {
          changes: { assigneeId: { from: null, to: userId } },
        },
      },
    ],
  );
  assert.deepEqual(
    buildTaskCreationActivityEntries({
      title: "Unassigned task",
      assigneeId: null,
    }),
    [{ type: "CREATED", details: { title: "Unassigned task" } }],
  );
});

test("changed status and assignment append separate task activity entries", () => {
  const previous: Task = {
    id: taskId,
    title: "Initial task",
    description: null,
    status: "OPEN",
    priority: "MEDIUM",
    assigneeId: null,
    dueDate: null,
    createdAt: new Date(createdAt),
    updatedAt: new Date(updatedAt),
  };
  const updated: Task = {
    ...previous,
    status: "IN_PROGRESS",
    assigneeId: userId,
  };

  assert.deepEqual(
    buildTaskActivityEntries(
      previous,
      updated,
      { status: updated.status, assigneeId: updated.assigneeId },
    ),
    [
      {
        type: "STATUS_CHANGED",
        details: { changes: { status: { from: "OPEN", to: "IN_PROGRESS" } } },
      },
      {
        type: "ASSIGNEE_CHANGED",
        details: { changes: { assigneeId: { from: null, to: userId } } },
      },
    ],
  );
});

const controllers: ApiControllers = {
  tasks: {
    async create(input) {
      task = {
        id: taskId,
        title: input.title,
        description: input.description ?? null,
        status: input.status ?? "OPEN",
        priority: input.priority ?? "MEDIUM",
        assigneeId: input.assigneeId ?? null,
        dueDate: input.dueDate ?? null,
        createdAt,
        updatedAt,
      };
      return task;
    },
    async list(input) {
      assert.equal(input.q, "launch");
      assert.equal(input.status, "OPEN");
      assert.equal(input.priority, "HIGH");
      assert.equal(input.assigneeId, userId);
      assert.equal(input.dueAfter, "2026-03-01T00:00:00.000Z");
      assert.equal(input.dueBefore, "2026-12-01T00:00:00.000Z");
      assert.equal(input.limit, 1);
      assert.equal(input.offset, 0);
      return [task];
    },
    async get(input) {
      if (input.id !== taskId) {
        throw new ORPCError("NOT_FOUND", { message: "Task not found" });
      }
      return task;
    },
    async update(input) {
      if (input.id !== taskId) {
        throw new ORPCError("NOT_FOUND", { message: "Task not found" });
      }
      task = {
        ...task,
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.priority !== undefined ? { priority: input.priority } : {}),
        ...(input.assigneeId !== undefined
          ? { assigneeId: input.assigneeId }
          : {}),
        dueDate: input.dueDate === undefined ? task.dueDate : input.dueDate,
        updatedAt,
      };
      return task;
    },
    async delete(input) {
      if (input.id !== taskId) {
        throw new ORPCError("NOT_FOUND", { message: "Task not found" });
      }
    },
    async updateStatus(input) {
      if (input.id !== taskId) {
        throw new ORPCError("NOT_FOUND", { message: "Task not found" });
      }
      task = { ...task, status: input.status, updatedAt };
      return task;
    },
    async assign(input) {
      if (input.id !== taskId) {
        throw new ORPCError("NOT_FOUND", { message: "Task not found" });
      }
      task = { ...task, assigneeId: input.assigneeId, updatedAt };
      return task;
    },
    async activities(input) {
      if (input.id !== taskId) {
        throw new ORPCError("NOT_FOUND", { message: "Task not found" });
      }
      return [{ ...activity, taskId: input.id }];
    },
    async recentActivities(input) {
      assert.equal(input.limit, 5);
      return [{
        ...activity,
        taskId,
        taskTitle: task.title,
        actorName: user.name,
      }];
    },
  },
  users: {
    async create(input) {
      return {
        ...user,
        id: "7269da8f-0db9-41bf-9928-663a318f3c1f",
        name: input.name,
        email: input.email,
      };
    },
    async list() {
      return [user];
    },
  },
};

const server = createServer(createApp(createApiRouter(controllers)));
let baseUrl: string;

before(async () => {
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test("Express REST endpoints and OpenAPI behavior", async (t) => {
  await t.test("GET /api/users", async () => {
    const response = await fetch(`${baseUrl}/api/users`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), [user]);
  });

  await t.test("POST /api/users", async () => {
    const response = await fetch(`${baseUrl}/api/users`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "New Teammate", email: "new@example.com" }),
    });
    assert.equal(response.status, 201);
    const created = await response.json();
    assert.equal(created.name, "New Teammate");
    assert.equal(created.email, "new@example.com");
  });

  await t.test("GET /health preserves the existing health endpoint", async () => {
    const response = await fetch(`${baseUrl}/health`);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).status, "OK");
  });

  await t.test("POST /api/tasks", async () => {
    const response = await fetch(`${baseUrl}/api/tasks`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: "Plan launch" }),
    });
    assert.equal(response.status, 201);
    assert.equal((await response.json()).title, "Plan launch");
  });

  await t.test("GET /api/tasks with search and filters", async () => {
    const query = new URLSearchParams({
      q: "launch",
      status: "OPEN",
      priority: "HIGH",
      assigneeId: userId,
      dueAfter: "2026-03-01T00:00:00.000Z",
      dueBefore: "2026-12-01T00:00:00.000Z",
      limit: "1",
      offset: "0",
    });
    const response = await fetch(`${baseUrl}/api/tasks?${query}`);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).length, 1);
  });

  await t.test("GET /api/tasks/{id}", async () => {
    const response = await fetch(`${baseUrl}/api/tasks/${taskId}`);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).id, taskId);
  });

  await t.test("PATCH /api/tasks/{id}", async () => {
    const response = await fetch(`${baseUrl}/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: "Launch checklist" }),
    });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).title, "Launch checklist");
  });

  await t.test("PATCH /api/tasks/{id}/status", async () => {
    const response = await fetch(`${baseUrl}/api/tasks/${taskId}/status`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: "IN_PROGRESS" }),
    });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).status, "IN_PROGRESS");
  });

  await t.test("PATCH /api/tasks/{id}/assignee", async () => {
    const response = await fetch(`${baseUrl}/api/tasks/${taskId}/assignee`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ assigneeId: userId }),
    });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).assigneeId, userId);
  });

  await t.test("GET /api/tasks/{id}/activities", async () => {
    const response = await fetch(`${baseUrl}/api/tasks/${taskId}/activities`);
    assert.equal(response.status, 200);
    assert.equal((await response.json())[0].type, "CREATED");
  });

  await t.test("GET /api/activities returns recent task activity", async () => {
    const response = await fetch(`${baseUrl}/api/activities?limit=5`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), [{
      ...activity,
      taskTitle: task.title,
      actorName: user.name,
    }]);
  });

  await t.test("DELETE /api/tasks/{id}", async () => {
    const response = await fetch(`${baseUrl}/api/tasks/${taskId}`, {
      method: "DELETE",
    });
    assert.equal(response.status, 204);
    assert.equal(await response.text(), "");
  });

  await t.test("invalid input and missing resources use consistent errors", async () => {
    const invalid = await fetch(`${baseUrl}/api/tasks`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({}),
    });
    assert.equal(invalid.status, 400);
    assert.equal(typeof (await invalid.json()).error.code, "string");

    const missing = await fetch(
      `${baseUrl}/api/tasks/7ca8e9da-8a60-4118-a3ac-1d1c99cdf75c`,
    );
    assert.equal(missing.status, 404);
    assert.deepEqual(await missing.json(), {
      error: { code: "NOT_FOUND", message: "Task not found" },
    });
  });

  await t.test("GET /api/openapi.json exposes the REST contract", async () => {
    const response = await fetch(`${baseUrl}/api/openapi.json`);
    const body = await response.text();
    assert.equal(response.status, 200, body);
    const specification = JSON.parse(body);
    assert.equal(specification.openapi, "3.1.1");
    assert.ok(specification.paths["/tasks"]);
    assert.ok(specification.paths["/activities"]);
    assert.ok(
      specification.paths["/tasks/{id}"].get.responses["404"].content[
        "application/json"
      ].schema.properties.error,
    );
  });
});
