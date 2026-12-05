import { db } from "./db/index.js";
import { createTasksController } from "./controllers/tasks.controller.js";
import { createUsersController } from "./controllers/users.controller.js";
import { createTasksRepository } from "./repositories/tasks.repository.js";
import { createUsersRepository } from "./repositories/users.repository.js";
import { createApiRouter } from "./orpc/router.js";
import { createTasksService } from "./services/tasks.service.js";
import { createUsersService } from "./services/users.service.js";

const tasksRepository = createTasksRepository(db);
const usersRepository = createUsersRepository(db);
const tasksService = createTasksService(tasksRepository, usersRepository);
const usersService = createUsersService(usersRepository);

export const apiRouter = createApiRouter({
  tasks: createTasksController(tasksService),
  users: createUsersController(usersService),
});
