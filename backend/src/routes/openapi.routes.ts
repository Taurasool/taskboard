import { OpenAPIHandler } from "@orpc/openapi/node";
import { OpenAPIReferencePlugin } from "@orpc/openapi/plugins";
import type { AnyRouter } from "@orpc/server";
import { ZodToJsonSchemaConverter } from "@orpc/zod/zod4";
import type { Express } from "express";

export function mountOpenApiRoutes(app: Express, router: AnyRouter): void {
  const handler = new OpenAPIHandler(router, {
    plugins: [
      new OpenAPIReferencePlugin({
        docsPath: "/docs",
        specPath: "/openapi.json",
        docsTitle: "Collaborative Task Board API",
        schemaConverters: [new ZodToJsonSchemaConverter()],
        specGenerateOptions: {
          customErrorResponseBodySchema: () => ({
            type: "object",
            properties: {
              error: {
                type: "object",
                properties: {
                  code: { type: "string" },
                  message: { type: "string" },
                },
                required: ["code", "message"],
              },
            },
            required: ["error"],
          }),
        },
      }),
    ],
    customErrorResponseBodyEncoder: (error) => ({
      error: {
        code: error.code,
        message: error.message,
      },
    }),
  });

  app.use(async (request, response, next) => {
    const { matched } = await handler.handle(request, response, {
      prefix: "/api",
      context: {},
    });

    if (!matched) {
      next();
    }
  });
}
