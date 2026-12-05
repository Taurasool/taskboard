
import cors from "cors";
import express from "express";
import type { AnyRouter } from "@orpc/server";
import { mountOpenApiRoutes } from "./routes/openapi.routes.js";
import { apiRouter } from "./api.js";

export function createApp(router: AnyRouter) {
  const app = express();

  app.use(cors());
  app.use(express.json());
  mountOpenApiRoutes(app, router);

  app.get("/", (_request, response) => {
    response.json({
      message: "Task Board API is running successfully!",
    });
  });

  app.get("/health", (_request, response) => {
    response.json({
      status: "OK",
      message: "Server is healthy",
    });
  });

  app.use("/api", (_request, response) => {
    response.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: "API route not found",
      },
    });
  });

  app.use((_request, response) => {
    response.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: "Route not found",
      },
    });
  });

  app.use(
    (
      error: unknown,
      _request: express.Request,
      response: express.Response,
      next: express.NextFunction,
    ) => {
      if (response.headersSent) {
        next(error);
        return;
      }

      console.error("Unhandled API error:", error);
      response.status(500).json({
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: "Internal server error",
        },
      });
    },
  );

  return app;
}

// Vercel serverless entry point
const app = createApp(apiRouter);

export default app;
