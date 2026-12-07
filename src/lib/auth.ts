import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "./prisma";
import { validateHandle } from "./handle";

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
  },
  emailVerification: {
    // Development stand-in for email delivery: the verification link is
    // printed to the server log until an SMTP provider is configured.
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
          if (existing) {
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
