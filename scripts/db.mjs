// Runs a local PostgreSQL cluster with embedded-postgres for development.
// Usage: pnpm db:start (keeps running until interrupted)
import { existsSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import EmbeddedPostgres from "embedded-postgres";

const databaseDir = path.join(process.cwd(), ".data", "postgres");
const databaseName = process.env.POSTGRES_DB ?? "social_blogging";
const port = Number(process.env.POSTGRES_PORT ?? 5432);

const pg = new EmbeddedPostgres({
  databaseDir,
  user: "postgres",
  password: "postgres",
  port,
  persistent: true,
  autoRehydrateSymlinks: true,
});

if (existsSync(path.join(databaseDir, "PG_VERSION"))) {
  console.log(`[db] Reusing cluster at ${databaseDir}`);
} else {
  console.log(`[db] Initialising cluster at ${databaseDir}`);
  await pg.initialise();
}

console.log(`[db] Starting PostgreSQL on port ${port}...`);
await pg.start();

const client = pg.getPgClient();
await client.connect();
const { rows } = await client.query(
  "SELECT 1 FROM pg_database WHERE datname = $1",
  [databaseName],
);
if (rows.length === 0) {
  console.log(`[db] Creating database "${databaseName}"`);
  await pg.createDatabase(databaseName);
} else {
  console.log(`[db] Database "${databaseName}" already exists`);
}
await client.end();

console.log(
  `[db] Ready: postgresql://postgres:postgres@localhost:${port}/${databaseName}`,
);

async function shutdown(signal) {
  console.log(`\n[db] Received ${signal}, stopping PostgreSQL...`);
  try {
    await pg.stop();
  } catch {
    // The cluster may already be down; exit either way.
  }
  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
