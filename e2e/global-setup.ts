import { type ChildProcess, spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import { cp, mkdir, readdir, realpath, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createDb } from "../packages/db/src/index.ts";
import { applyMigrations } from "../packages/db/test/migrations.ts";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const e2eWorkspaceDirectory = join(root, ".design", `e2e-web-${process.pid}`);
const e2eRuntimeModulesDirectory = join(tmpdir(), `revtrail-e2e-modules-${process.pid}`);
const sourceWebDirectory = join(root, "apps/web");
const webDirectory = join(e2eWorkspaceDirectory, "apps/web");
const trackerDirectory = join(root, "apps/tracker");
const webPort = process.env.E2E_WEB_PORT ?? "3300";
const trackerPort = process.env.E2E_TRACKER_PORT ?? "8878";
const databaseUrl =
  process.env.E2E_DATABASE_URL ?? "postgres://e2e:e2e@127.0.0.1:55432/revtrail_e2e";
const webUrl = `http://localhost:${webPort}`;
const trackerUrl = `http://localhost:${trackerPort}`;

function assertThrowawayDatabase(value: string): void {
  const url = new URL(value);
  const databaseName = decodeURIComponent(url.pathname.slice(1));
  if (
    !new Set(["localhost", "127.0.0.1", "::1"]).has(url.hostname) ||
    !databaseName.endsWith("_e2e")
  ) {
    throw new Error("E2E_DATABASE_URL must point to a local database whose name ends in _e2e.");
  }
}

function childEnvironment(overrides: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const authEmailEnabled = process.env.E2E_AUTH_EMAIL_ENABLED ?? "true";
  const safeEnvironment: NodeJS.ProcessEnv = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (
      /DATABASE_URL|BETTER_AUTH|RESEND|UPSTASH|GITHUB|GOOGLE|EMAIL_FROM|^AUTH_EMAIL_ENABLED$/i.test(
        key,
      )
    )
      continue;
    safeEnvironment[key] = value;
  }
  return {
    ...safeEnvironment,
    NODE_ENV: "development",
    NEXT_TELEMETRY_DISABLED: "1",
    NODE_PATH: [e2eRuntimeModulesDirectory, process.env.NODE_PATH].filter(Boolean).join(sep),
    DATABASE_URL: databaseUrl,
    BETTER_AUTH_SECRET: "revtrail-e2e-only-secret-value-32-characters-long",
    BETTER_AUTH_URL: webUrl,
    AUTH_EMAIL_ENABLED: authEmailEnabled,
    ...(authEmailEnabled === "false" && {
      RESEND_API_KEY: "placeholder-resend-key",
      EMAIL_FROM: "Revtrail <hello@yourdomain.com>",
    }),
    GITHUB_CLIENT_ID: "placeholder-github-client-id",
    GITHUB_CLIENT_SECRET: "placeholder-github-client-secret",
    NEXT_PUBLIC_TRACKER_URL: trackerUrl,
    INTEGRATIONS_ENCRYPTION_KEY: Buffer.alloc(32, 12).toString("base64"),
    CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE: databaseUrl,
    WRANGLER_SEND_METRICS: "false",
    XDG_CONFIG_HOME: join(tmpdir(), "revtrail-e2e-xdg"),
    ...overrides,
  };
}

async function resetDatabase(): Promise<void> {
  const db = createDb(databaseUrl);
  const client = db.$client;
  try {
    await client.unsafe("DROP SCHEMA IF EXISTS public CASCADE");
    await client.unsafe("CREATE SCHEMA public");
    await client.unsafe("DROP SCHEMA IF EXISTS drizzle CASCADE");
    await client.unsafe("CREATE SCHEMA drizzle");
    await applyMigrations(async (statement) => {
      await client.unsafe(statement);
    });
    await seedDemoSite(client);
  } finally {
    await db.$client.end();
  }
}

async function prepareE2eWorkspace(): Promise<void> {
  const skippedEntries = new Set([".next", ".open-next", "node_modules"]);
  await rm(e2eWorkspaceDirectory, { recursive: true, force: true });
  await cp(sourceWebDirectory, webDirectory, {
    recursive: true,
    filter(source) {
      const path = relative(sourceWebDirectory, source);
      if (!path) return true;
      return !path.split(sep).some((part) => skippedEntries.has(part) || part.startsWith(".env"));
    },
  });
  const sourceNodeModules = join(sourceWebDirectory, "node_modules");
  const e2eNodeModules = join(webDirectory, "node_modules");
  await mkdir(e2eNodeModules, { recursive: true });
  for (const entry of await readdir(sourceNodeModules)) {
    if (entry === ".bin") continue;
    const sourceEntry = join(sourceNodeModules, entry);
    const destinationEntry = join(e2eNodeModules, entry);
    if (entry.startsWith("@")) {
      await mkdir(destinationEntry);
      for (const packageName of await readdir(sourceEntry)) {
        await symlink(
          await realpath(join(sourceEntry, packageName)),
          join(destinationEntry, packageName),
          "dir",
        );
      }
      continue;
    }
    await symlink(await realpath(sourceEntry), destinationEntry, "dir");
  }
  await Promise.all([
    symlink(join(root, "tsconfig.base.json"), join(e2eWorkspaceDirectory, "tsconfig.base.json")),
  ]);
  await prepareRuntimeModules();
}

async function prepareRuntimeModules(): Promise<void> {
  await rm(e2eRuntimeModulesDirectory, { recursive: true, force: true });
  for (const [scope, name] of [
    ["@next", "swc-linux-x64-gnu"],
    ["@cloudflare", "workerd-linux-64"],
  ]) {
    const cachePrefix = `${scope}+${name}@`;
    const cacheEntry = (await readdir(join(root, "node_modules/.bun"))).find((entry) =>
      entry.startsWith(cachePrefix),
    );
    if (!cacheEntry) throw new Error(`E2E runtime package ${scope}/${name} is not installed.`);

    const scopeDirectory = join(e2eRuntimeModulesDirectory, scope);
    await mkdir(scopeDirectory, { recursive: true });
    const packagePath = join(root, "node_modules/.bun", cacheEntry, "node_modules", scope, name);
    await symlink(await realpath(packagePath), join(scopeDirectory, name), "dir");
  }
}

async function seedDemoSite(client: ReturnType<typeof createDb>["$client"]): Promise<void> {
  const now = new Date();
  const startedAt = new Date(now.getTime() - 20 * 60_000);
  const lastSeen = new Date(now.getTime() - 15 * 60_000);

  await client.unsafe(
    'INSERT INTO "user" (id, name, email, email_verified, created_at, updated_at) VALUES ($1, $2, $3, true, $4, $4)',
    ["demo-user", "Acme Analytics Demo", "demo@revtrail.app", now.toISOString()],
  );
  await client.unsafe(
    "INSERT INTO sites (id, owner_id, name, domain, timezone, created_at) VALUES ($1, $2, $3, $4, $5, $6)",
    [
      "site_demo",
      "demo-user",
      "Acme Analytics (demo)",
      "demo.revtrail.app",
      "America/New_York",
      now.toISOString(),
    ],
  );
  await client.unsafe(
    "INSERT INTO visitors (site_id, visitor_id, first_seen, last_seen, first_referrer_host, first_utm_source) VALUES ($1, $2, $3, $4, $5, $6)",
    [
      "site_demo",
      "demo-visitor",
      startedAt.toISOString(),
      lastSeen.toISOString(),
      "google.com",
      "google",
    ],
  );
  await client.unsafe(
    `INSERT INTO sessions (
      site_id, session_id, visitor_id, started_at, last_seen, entry_path, exit_path, pageviews,
      referrer, referrer_host, country, region, city, device, browser, os, screen_width, lang
    ) VALUES ($1, $2, $3, $4, $5, '/', '/pricing', 2, $6, 'google.com', 'US', 'California', 'San Francisco', 'desktop', 'Chrome', 'macOS', 1440, 'en-US')`,
    [
      "site_demo",
      "demo-session",
      "demo-visitor",
      startedAt.toISOString(),
      lastSeen.toISOString(),
      "https://www.google.com/search",
    ],
  );
  await client.unsafe(
    `INSERT INTO events (event_id, site_id, session_id, visitor_id, ts, type, hostname, path, title)
    VALUES
      ('00000000-0000-4000-8000-000000000901', 'site_demo', 'demo-session', 'demo-visitor', $1, 'pageview', 'demo.revtrail.app', '/', 'Home'),
      ('00000000-0000-4000-8000-000000000902', 'site_demo', 'demo-session', 'demo-visitor', $2, 'pageview', 'demo.revtrail.app', '/pricing', 'Pricing')`,
    [startedAt.toISOString(), lastSeen.toISOString()],
  );
  await client.unsafe(
    `INSERT INTO events (event_id, site_id, session_id, visitor_id, ts, type, name, hostname, path, props)
    VALUES ($1, 'site_demo', 'demo-session', 'demo-visitor', $2, 'custom', 'signup', 'demo.revtrail.app', '/signup', $3::jsonb)`,
    [
      "00000000-0000-4000-8000-000000000903",
      lastSeen.toISOString(),
      JSON.stringify({ plan: "pro" }),
    ],
  );
}

function startProcess(
  name: string,
  executable: string,
  args: string[],
  cwd: string,
  logStream: NodeJS.WritableStream,
  environment: NodeJS.ProcessEnv = {},
): ChildProcess {
  const child = spawn(executable, args, {
    cwd,
    env: childEnvironment(environment),
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout?.pipe(logStream, { end: false });
  child.stderr?.pipe(logStream, { end: false });
  child.on("error", () => undefined);
  child.on("exit", (code) => {
    if (code !== null && code !== 0)
      process.stderr.write(`E2E ${name} process exited with code ${code}.\n`);
  });
  return child;
}

async function stopProcesses(children: ChildProcess[]): Promise<void> {
  for (const child of children) {
    if (child.exitCode === null) child.kill("SIGTERM");
  }
  await Promise.all(
    children.map(
      (child) =>
        new Promise<void>((resolvePromise) => {
          if (child.exitCode !== null) return resolvePromise();
          const timeout = setTimeout(() => {
            child.kill("SIGKILL");
            resolvePromise();
          }, 5_000);
          child.once("exit", () => {
            clearTimeout(timeout);
            resolvePromise();
          });
        }),
    ),
  );
}

async function waitForHttp(name: string, url: string, child: ChildProcess): Promise<void> {
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null)
      throw new Error(`E2E ${name} server exited before becoming ready.`);
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1_000) });
      if (response.ok) return;
    } catch {
      // The readiness loop retries while each server starts.
    }
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 250));
  }
  throw new Error(`E2E ${name} server did not become ready within 90 seconds.`);
}

export default async function globalSetup(): Promise<() => Promise<void>> {
  assertThrowawayDatabase(databaseUrl);
  await resetDatabase();
  await prepareE2eWorkspace();

  const logPath = join(tmpdir(), "revtrail-e2e-server.log");
  await mkdir(join(tmpdir(), "revtrail-e2e-xdg"), { recursive: true });
  const logStream = createWriteStream(logPath, { flags: "w" });
  process.env.E2E_SERVER_LOG_PATH = logPath;
  const tracker = startProcess(
    "tracker",
    "bun",
    ["x", "wrangler", "dev", "--local", "--ip", "0.0.0.0", "--port", trackerPort],
    trackerDirectory,
    logStream,
  );
  const web = startProcess(
    "web",
    "node",
    [
      join(webDirectory, "node_modules/next/dist/bin/next"),
      "dev",
      "--hostname",
      "0.0.0.0",
      "--port",
      webPort,
    ],
    webDirectory,
    logStream,
  );
  const children = [tracker, web];

  try {
    await Promise.all([
      waitForHttp("tracker", `${trackerUrl}/health`, tracker),
      waitForHttp("web", webUrl, web),
    ]);
  } catch (error) {
    await stopProcesses(children);
    logStream.end();
    await rm(e2eWorkspaceDirectory, { recursive: true, force: true });
    await rm(e2eRuntimeModulesDirectory, { recursive: true, force: true });
    throw error;
  }

  return async () => {
    await stopProcesses(children);
    logStream.end();
    await rm(e2eWorkspaceDirectory, { recursive: true, force: true });
    await rm(e2eRuntimeModulesDirectory, { recursive: true, force: true });
  };
}
