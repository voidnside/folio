// Loads .env (DATABASE_URL, BETTER_AUTH_*) for tests run from apps/api.
import "dotenv/config";

// Tests create fixture accounts through the sign-up endpoint; the demo gate
// keeps sign-up disabled outside tests. Set before any auth import.
process.env.ALLOW_SIGN_UP = "true";
