import { oc } from "@orpc/contract";
import { z } from "zod";
import {
  createUserInputSchema,
  userResponseSchema,
} from "../schemas/user.schemas.js";

export const usersContract = oc.router({
  create: oc
    .route({
      method: "POST",
      path: "/users",
      successStatus: 201,
      summary: "Add a team member",
      tags: ["Users"],
    })
    .input(createUserInputSchema)
    .output(userResponseSchema),
  list: oc
    .route({
      method: "GET",
      path: "/users",
      summary: "Get all users",
      tags: ["Users"],
    })
    .output(z.array(userResponseSchema)),
});
