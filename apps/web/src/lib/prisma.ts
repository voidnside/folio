// Loads .env when this module is imported outside Next.js (e.g. by the
// Better Auth or Prisma CLIs). Next.js already provides env vars at runtime.
import "dotenv/config";

import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as {
  prismaInstance?: PrismaClient;
};

function createClient(): PrismaClient {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not set");
  }

  const adapter = new PrismaPg({
    connectionString: databaseUrl,
  });

  return new PrismaClient({ adapter });
}

// Reuse one client across dev hot reloads and request handlers; each client
// owns a connection pool.
export const prisma = globalForPrisma.prismaInstance ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prismaInstance = prisma;
}
