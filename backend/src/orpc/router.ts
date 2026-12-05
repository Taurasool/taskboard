import { implement } from "@orpc/server";
import { apiContract } from "../contracts/index.js";
import type { TasksController } from "../controllers/tasks.controller.js";
import type { UsersController } from "../controllers/users.controller.js";

const procedures = implement(apiContract);

export interface ApiControllers {
  tasks: TasksController;
  users: UsersController;
}

export function createApiRouter(controllers: ApiControllers) {
  return procedures.router({
    activities: procedures.activities.router({
      recent: procedures.activities.recent.handler(({ input }) =>
        controllers.tasks.recentActivities(input),
      ),
    }),
    tasks: procedures.tasks.router({
      create: procedures.tasks.create.handler(({ input }) =>
        controllers.tasks.create(input),
      ),
      list: procedures.tasks.list.handler(({ input }) =>
        controllers.tasks.list(input),
      ),
      get: procedures.tasks.get.handler(({ input }) =>
        controllers.tasks.get(input),
      ),
      update: procedures.tasks.update.handler(({ input }) =>
        controllers.tasks.update(input),
      ),
      delete: procedures.tasks.delete.handler(({ input }) =>
        controllers.tasks.delete(input),
      ),
      updateStatus: procedures.tasks.updateStatus.handler(({ input }) =>
        controllers.tasks.updateStatus(input),
      ),
      assign: procedures.tasks.assign.handler(({ input }) =>
        controllers.tasks.assign(input),
      ),
      activities: procedures.tasks.activities.handler(({ input }) =>
        controllers.tasks.activities(input),
      ),
    }),
    users: procedures.users.router({
      create: procedures.users.create.handler(({ input }) =>
        controllers.users.create(input),
      ),
      list: procedures.users.list.handler(() => controllers.users.list()),
    }),
  });
}
