import { createDb, sites, user } from "@revtrail/db";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is required to seed local development data.");

const db = createDb(databaseUrl);
const now = new Date();

try {
  await db
    .insert(user)
    .values({
      id: "dev-user",
      name: "Dev",
      email: "dev@revtrail.local",
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing();

  await db
    .insert(sites)
    .values({
      id: "site_dev",
      ownerId: "dev-user",
      name: "Local test",
      domain: "localhost",
    })
    .onConflictDoNothing();
} finally {
  await db.$client.end();
}

console.log("Seeded site_dev (domain: localhost)");
