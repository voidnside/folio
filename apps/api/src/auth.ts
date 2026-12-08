import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";

import { prisma } from "./db";
import { validateHandle } from "./domain/handle";

const webOrigin = process.env.WEB_ORIGIN ?? "http://localhost:3000";

// The API is the auth authority. Browser requests reach it through the web
// app's same-origin /api rewrite (or directly in tests), so BETTER_AUTH_URL
// in .env stays pointed at the web origin — verification links and redirects
// must land there.
export const auth = betterAuth({
  trustedOrigins: [webOrigin],
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    // Settled for the demo: sign-up is off by default and only enabled when
    // ALLOW_SIGN_UP=true (private local demo uses seeded accounts; the gate
    // is for testing or a future public launch).
    disableSignUp: process.env.ALLOW_SIGN_UP !== "true",
  },
  // Settled rule: sessions last 30 days and roll forward with activity.
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
  emailVerification: {
    // Development stand-in for email delivery: the verification link is
    // printed to the API server log until an SMTP provider is configured.
    sendVerificationEmail: async ({ user, url }) => {
      console.log(`[auth] Verification link for ${user.email}: ${url}`);
    },
  },
  user: {
    additionalFields: {
      handle: {
        type: "string",
        required: true,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        // Normalize and validate the handle, and enforce uniqueness, close
        // to the data rather than only in the sign-up form.
        before: async (user) => {
          const raw = (user as { handle?: unknown }).handle;
          const validation = validateHandle(String(raw ?? ""));
          if (!validation.ok) {
            throw new APIError("BAD_REQUEST", { message: validation.error });
          }
          const existing = await prisma.user.findUnique({
            where: { handle: validation.handle },
          });
          const alias = await prisma.handleAlias.findUnique({
            where: { fromHandle: validation.handle },
            select: { userId: true },
          });
          if (existing || alias) {
            throw new APIError("BAD_REQUEST", {
              message: "That handle is already taken.",
            });
          }
          return { data: { ...user, handle: validation.handle } };
        },
      },
    },
  },
});
