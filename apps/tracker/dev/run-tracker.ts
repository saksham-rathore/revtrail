import { resolve } from "node:path";

const trackerDir = resolve(import.meta.dir, "..");
const trailDir = resolve(trackerDir, "../../packages/trail");
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) throw new Error("DATABASE_URL is required to run the local tracker.");

const build = Bun.spawn(["bun", "run", "build"], {
  cwd: trailDir,
  stdin: "inherit",
  stdout: "inherit",
  stderr: "inherit",
});

const buildExitCode = await build.exited;
if (buildExitCode !== 0) {
  process.exitCode = buildExitCode;
} else {
  const tracker = Bun.spawn(["bunx", "wrangler", "dev", "--port", "8787", "--local"], {
    cwd: trackerDir,
    env: {
      ...Bun.env,
      CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE: databaseUrl,
    },
    stdin: "inherit",
    stdout: "inherit",
    stderr: "inherit",
  });

  process.exitCode = await tracker.exited;
}
