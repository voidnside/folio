import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";

// The browser talks to the API's Better Auth endpoints through the web app's
// same-origin /api rewrite, so no baseURL is needed.
export const authClient = createAuthClient({
  plugins: [
    inferAdditionalFields({
      user: {
        handle: { type: "string" },
      },
    }),
  ],
});
