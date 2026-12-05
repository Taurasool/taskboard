import assert from "node:assert/strict";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { eq } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

if (!testDatabaseUrl) {
  throw new Error(
    "Set TEST_DATABASE_URL to a disposable local PostgreSQL database whose name contains 'test'.",
  );
}

const parsedTestDatabaseUrl = new URL(testDatabaseUrl);
const databaseName = decodeURIComponent(parsedTestDatabaseUrl.pathname.slice(1));
if (
  !["localhost", "127.0.0.1", "::1"].includes(parsedTestDatabaseUrl.hostname) ||
  !/test/i.test(databaseName)
) {
  throw new Error(
    "Refusing integration tests: TEST_DATABASE_URL must use a loopback host and a database name containing 'test'.",
  );
}

process.env.DATABASE_URL = testDatabaseUrl;

const [{ client, db }, { createApp }, { apiRouter }, { tasks }, { users }] =
  await Promise.all([
    import("../src/db/index.js"),
    import("../src/app.js"),
    import("../src/api.js"),
    import("../src/db/schema/tasks.js"),
    import("../src/db/schema/users.js"),
  ]);

test(
  "PostgreSQL migrations and task API integration",
  { timeout: 60_000 },
  async () => {
    let server: ReturnType<typeof createServer> | undefined;
    let baseUrl: string | undefined;
    let createdUserId: string | undefined;
    let createdTaskId: string | undefined;

    try {
      await migrate(db, { migrationsFolder: "./drizzle" });
      server = createServer(createApp(apiRouter));
      await new Promise<void>((resolve, reject) => {
        server?.once("error", reject);
        server?.listen(0, "127.0.0.1", resolve);
      });
      const address = server.address() as AddressInfo;
      baseUrl = `http://127.0.0.1:${address.port}`;

      const userResponse = await fetch(`${baseUrl}/api/users`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "Integration Teammate",
          email: `integration-${randomUUID()}@example.test`,
        }),
      });
      assert.equal(userResponse.status, 201);
      const user = (await userResponse.json()) as { id: string };
      createdUserId = user.id;

      const taskResponse = await fetch(`${baseUrl}/api/tasks`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: `PostgreSQL integration ${randomUUID()}`,
          description: "Searchable database-backed task",
          status: "OPEN",
          priority: "CRITICAL",
          assigneeId: user.id,
          dueDate: "2030-01-01T23:59:59.999Z",
        }),
      });
      assert.equal(taskResponse.status, 201);
      const createdTask = (await taskResponse.json()) as {
        id: string;
        title: string;
        assigneeId: string;
      };
      createdTaskId = createdTask.id;
      assert.equal(createdTask.assigneeId, user.id);

      const filteredResponse = await fetch(
        `${baseUrl}/api/tasks?q=PostgreSQL&status=OPEN&priority=CRITICAL&assigneeId=${user.id}`,
      );
      assert.equal(filteredResponse.status, 200);
      const filteredTasks = (await filteredResponse.json()) as Array<{
        id: string;
      }>;
      assert.ok(filteredTasks.some((task) => task.id === createdTask.id));

      const updateResponse = await fetch(
        `${baseUrl}/api/tasks/${createdTask.id}`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ title: "Updated PostgreSQL integration task" }),
        },
      );
      assert.equal(updateResponse.status, 200);
      assert.equal(
        (await updateResponse.json() as { title: string }).title,
        "Updated PostgreSQL integration task",
      );

      const statusResponse = await fetch(
        `${baseUrl}/api/tasks/${createdTask.id}/status`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ status: "IN_PROGRESS" }),
        },
      );
      assert.equal(statusResponse.status, 200);

      const assignmentResponse = await fetch(
        `${baseUrl}/api/tasks/${createdTask.id}/assignee`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ assigneeId: null }),
        },
      );
      assert.equal(assignmentResponse.status, 200);

      const activitiesResponse = await fetch(
        `${baseUrl}/api/tasks/${createdTask.id}/activities`,
      );
      assert.equal(activitiesResponse.status, 200);
      const activities = (await activitiesResponse.json()) as Array<{
        type: string;
        details: { changes?: Record<string, unknown> };
      }>;
      assert.deepEqual(
        activities.map((activity) => activity.type),
        ["CREATED", "ASSIGNEE_CHANGED", "UPDATED", "STATUS_CHANGED", "ASSIGNEE_CHANGED"],
      );
      assert.equal(activities.length, 5);

      const deleteResponse = await fetch(
        `${baseUrl}/api/tasks/${createdTask.id}`,
        { method: "DELETE" },
      );
      assert.equal(deleteResponse.status, 204);
      const missingTaskResponse = await fetch(
        `${baseUrl}/api/tasks/${createdTask.id}`,
      );
      assert.equal(missingTaskResponse.status, 404);
    } finally {
      if (server?.listening) {
        await new Promise<void>((resolve, reject) => {
          server?.close((error) => (error ? reject(error) : resolve()));
        });
      }
      if (createdTaskId) {
        await db.delete(tasks).where(eq(tasks.id, createdTaskId));
      }
      if (createdUserId) {
        await db.delete(users).where(eq(users.id, createdUserId));
      }
      await client.end();
    }
  },
);
