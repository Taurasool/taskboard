import { oc } from "@orpc/contract";
import { z } from "zod";
import {
  recentTaskActivitiesInputSchema,
  recentTaskActivityResponseSchema,
} from "../schemas/task.schemas.js";

export const activitiesContract = oc.router({
  recent: oc
    .route({
      method: "GET",
      path: "/activities",
      summary: "Get recent task activity",
      tags: ["Activities"],
    })
    .input(recentTaskActivitiesInputSchema)
    .output(z.array(recentTaskActivityResponseSchema)),
});
