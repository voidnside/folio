import Fastify from "fastify";
import { fromNodeHeaders } from "better-auth/node";

import { auth } from "./auth";

const port = Number(process.env.API_PORT ?? 4000);
const host = process.env.API_HOST ?? "127.0.0.1";

const app = Fastify({ logger: true });

app.get("/api/health", async () => ({ ok: true, service: "social-blogging-api" }));

// Better Auth's Fastify integration (official pattern): rebuild a fetch
// Request from the Fastify request and forward the Response headers/status.
app.route({
  method: ["GET", "POST"],
  url: "/api/auth/*",
  async handler(request, reply) {
    try {
      // Prefer the original host when the request came through the web
      // app's /api rewrite proxy.
      const hostHeader =
        (request.headers["x-forwarded-host"] as string | undefined) ??
        request.headers.host ??
        `localhost:${port}`;
      const url = new URL(request.url, `http://${hostHeader}`);

      const headers = new Headers(fromNodeHeaders(request.headers));
      // The body is re-serialized below, so the original length is invalid.
      headers.delete("content-length");

      const init: RequestInit = { method: request.method, headers };
      if (request.method !== "GET" && request.method !== "HEAD" && request.body !== undefined) {
        init.body = JSON.stringify(request.body);
      }

      const response = await auth.handler(new Request(url.toString(), init));

      reply.status(response.status);
      response.headers.forEach((value, key) => reply.header(key, value));
      return reply.send(response.body ? await response.text() : null);
    } catch (error) {
      request.log.error(error, "auth handler failed");
      return reply.status(500).send({
        error: { code: "AUTH_FAILURE", message: "Internal authentication error" },
      });
    }
  },
});

async function main() {
  try {
    await app.listen({ port, host });
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

void main();
