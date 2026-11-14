import type { EventType } from "@revtrail/db";
import { Hono } from "hono";

export type TrackerEventType = EventType;

export const app = new Hono();

app.get("/health", (context) => context.text("ok"));

app.get("/trail.js", (context) =>
  context.text("// trail.js placeholder", 200, {
    "Cache-Control": "public, max-age=300",
    "Content-Type": "application/javascript; charset=utf-8",
  }),
);

app.post("/collect", (context) => {
  // TODO: validate the payload → filter bots → enrich from request.cf and the user agent → enqueue in Cloudflare Queue → batch insert into Neon.
  return context.body(null, 202);
});
