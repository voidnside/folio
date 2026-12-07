import Fastify, { type FastifyError } from "fastify";
import swagger from "@fastify/swagger";
import { type TypeBoxTypeProvider } from "@fastify/type-provider-typebox";
import { Type } from "@sinclair/typebox";
import { fromNodeHeaders } from "better-auth/node";

import { auth } from "./auth";
import { ApiError } from "./errors";
import { commonSchemas } from "./schemas/common";
import { meSchemas } from "./schemas/me";
import { publicRoutes } from "./routes/v1/public";
import { feedRoutes } from "./routes/v1/feed";
import { ownerRoutes } from "./routes/v1/owner";
import { meRoutes } from "./routes/v1/me";

type BuildOptions = { logger?: boolean };

export async function buildApp(options: BuildOptions = {}) {
  const app = Fastify({ logger: options.logger ?? true }).withTypeProvider<
    TypeBoxTypeProvider
  >();

  // Code-first contract: route schemas below generate this OpenAPI document,
  // which in turn generates the client types in packages/api-client.
  await app.register(swagger, {
    // Keep schema $ids as component names (default would emit def-0, def-1...).
    refResolver: {
      buildLocalReference(json, _baseUri, _fragment, index) {
        const id = (json as { $id?: string }).$id;
        return typeof id === "string" ? id : `def-${index}`;
      },
    },
    openapi: {
      info: {
        title: "Social Blogging API",
        version: "0.1.0",
        description:
          "Versioned REST API for the Social Blogging web app and future clients.",
      },
      tags: [
        { name: "public", description: "Public, slug-addressable reads" },
        { name: "feed", description: "Authenticated reader feeds" },
      ],
    },
  });

  // Register shared DTO schemas once; route schemas reference them with
  // Type.Ref, which is what produces named components in the OpenAPI doc.
  for (const schema of [...commonSchemas, ...meSchemas]) {
    app.addSchema(schema);
  }

  // One error shape for every failure: { error: { code, message, fieldErrors? } }
  app.setErrorHandler((error: FastifyError | ApiError, request, reply) => {
    if (error instanceof ApiError) {
      return reply.status(error.statusCode).send({
        error: {
          code: error.code,
          message: error.message,
          ...(error.fieldErrors ? { fieldErrors: error.fieldErrors } : {}),
        },
      });
    }

    if (error.validation) {
      const fieldErrors: Record<string, string[]> = {};
      for (const issue of error.validation) {
        const field = String(issue.instancePath || issue.schemaPath || "body")
          .replace(/^\//, "")
          .split("/")[0];
        (fieldErrors[field] ??= []).push(issue.message ?? "Invalid value");
      }
      return reply.status(400).send({
        error: {
          code: "VALIDATION_ERROR",
          message: error.message,
          fieldErrors,
        },
      });
    }

    request.log.error(error);
    return reply.status(500).send({
      error: { code: "INTERNAL_ERROR", message: "Internal server error" },
    });
  });

  app.setNotFoundHandler((request, reply) =>
    reply.status(404).send({
      error: {
        code: "NOT_FOUND",
        message: `Route ${request.method} ${request.url} not found`,
      },
    }),
  );

  app.get(
    "/api/health",
    {
      schema: {
        tags: ["public"],
        summary: "Liveness check",
        response: {
          200: Type.Object({
            ok: Type.Boolean(),
            service: Type.String(),
          }),
        },
      },
    },
    async () => ({ ok: true, service: "social-blogging-api" }),
  );

  // Generated OpenAPI document (code-first from route schemas).
  app.get(
    "/api/openapi.json",
    { schema: { hide: true } },
    async () => app.swagger(),
  );

  // Better Auth: official Fastify integration (moved here in Phase 3).
  app.route({
    method: ["GET", "POST"],
    url: "/api/auth/*",
    schema: { hide: true },
    async handler(request, reply) {
      try {
        const hostHeader =
          (request.headers["x-forwarded-host"] as string | undefined) ??
          request.headers.host ??
          "localhost";
        const url = new URL(request.url, `http://${hostHeader}`);

        const headers = new Headers(fromNodeHeaders(request.headers));
        // The body is re-serialized below, so the original length is invalid.
        headers.delete("content-length");

        const init: RequestInit = { method: request.method, headers };
        if (
          request.method !== "GET" &&
          request.method !== "HEAD" &&
          request.body !== undefined
        ) {
          init.body = JSON.stringify(request.body);
        }

        const response = await auth.handler(new Request(url.toString(), init));

        reply.status(response.status);
        response.headers.forEach((value, key) => reply.header(key, value));
        return reply.send(response.body ? await response.text() : null);
      } catch (error) {
        request.log.error(error, "auth handler failed");
        return reply.status(500).send({
          error: {
            code: "AUTH_FAILURE",
            message: "Internal authentication error",
          },
        });
      }
    },
  });

  await app.register(publicRoutes);
  await app.register(feedRoutes);
  await app.register(ownerRoutes);
  await app.register(meRoutes);

  return app;
}
