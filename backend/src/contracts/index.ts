import { oc } from "@orpc/contract";
import { activitiesContract } from "./activities.contract.js";
import { tasksContract } from "./tasks.contract.js";
import { usersContract } from "./users.contract.js";

export const apiContract = oc
  .errors({
    BAD_REQUEST: { status: 400, message: "Invalid request" },
    NOT_FOUND: { status: 404, message: "Resource not found" },
    INTERNAL_SERVER_ERROR: {
      status: 500,
      message: "Internal server error",
    },
  })
  .router({
    activities: activitiesContract,
    tasks: tasksContract,
    users: usersContract,
  });
