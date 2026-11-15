import { createDb, eq, events, sessions, sites, user, visitors } from "@revtrail/db";
import type { NewEvent, NewSession, NewVisitor } from "@revtrail/db/schema";
import { generateDemoData } from "./demo-data/generator";

const SITE_ID = "site_demo";
const OWNER_ID = "demo-user";
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is required to seed demo data.");

function batches<T>(rows: T[], size = 1_000): T[][] {
  const output: T[][] = [];
  for (let offset = 0; offset < rows.length; offset += size)
    output.push(rows.slice(offset, offset + size));
  return output;
}

async function insertBatches<T>(
  rows: T[],
  insert: (batch: T[]) => Promise<unknown>,
): Promise<void> {
  for (const batch of batches(rows)) await insert(batch);
}

const startedAt = performance.now();
const now = new Date();
const data = generateDemoData({ now });
const db = createDb(databaseUrl);

try {
  await db.transaction(async (tx) => {
    await tx.delete(sites).where(eq(sites.id, SITE_ID));

    await tx
      .insert(user)
      .values({
        id: OWNER_ID,
        name: "Acme Analytics Demo",
        email: "demo@revtrail.app",
        emailVerified: true,
        image: null,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing({ target: user.id });

    await tx.insert(sites).values({
      id: SITE_ID,
      ownerId: OWNER_ID,
      name: "Acme Analytics (demo)",
      domain: "demo.revtrail.app",
      timezone: "America/New_York",
      createdAt: now,
    });

    await insertBatches<NewVisitor>(data.visitors, (batch) => tx.insert(visitors).values(batch));
    await insertBatches<NewSession>(data.sessions, (batch) => tx.insert(sessions).values(batch));
    await insertBatches<NewEvent>(data.events, (batch) => tx.insert(events).values(batch));
  });
} finally {
  await db.$client.end();
}

const seconds = ((performance.now() - startedAt) / 1_000).toFixed(1);
console.log(
  `Seeded ${SITE_ID}: ${data.visitors.length.toLocaleString()} visitors, ` +
    `${data.sessions.length.toLocaleString()} sessions, ${data.events.length.toLocaleString()} events ` +
    `in ${seconds}s.`,
);
