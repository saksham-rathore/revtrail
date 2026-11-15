import { z } from "zod";

const utmSchema = z
  .object({
    source: z.string().max(200).optional(),
    medium: z.string().max(200).optional(),
    campaign: z.string().max(200).optional(),
    term: z.string().max(200).optional(),
    content: z.string().max(200).optional(),
  })
  .strip();

const propValueSchema = z.union([z.string().max(200), z.number().finite(), z.boolean()]);
const propsSchema = z.record(z.string().max(64), propValueSchema).superRefine((props, context) => {
  if (Object.keys(props).length > 20) {
    context.addIssue({ code: "custom", message: "Too many properties" });
  }
});

const pathSchema = z
  .string()
  .min(1)
  .max(512)
  .refine((path) => path.startsWith("/") && !/[?#]/.test(path), "Path must be a pathname only");

const referrerSchema = z
  .string()
  .max(512)
  .refine((referrer) => {
    try {
      const url = new URL(referrer);
      return (
        (url.protocol === "http:" || url.protocol === "https:") &&
        !url.username &&
        !url.password &&
        !referrer.includes("?") &&
        !referrer.includes("#") &&
        referrer === `${url.origin}${url.pathname}`
      );
    } catch {
      return false;
    }
  }, "Referrer must contain an origin and pathname only");

export const trailPayloadSchema = z
  .object({
    site: z.string().min(1).max(128),
    type: z.enum(["pageview", "custom", "engagement", "identify"]),
    hostname: z
      .string()
      .min(1)
      .max(253)
      .refine((hostname) => hostname === hostname.toLowerCase(), "Hostname must be lowercase"),
    path: pathSchema,
    title: z.string().max(200).optional(),
    referrer: referrerSchema.optional(),
    visitorId: z.string().min(1).max(128),
    sessionId: z.string().min(1).max(128),
    screenWidth: z.number().int().nonnegative(),
    lang: z.string().max(64).optional(),
    utm: utmSchema.optional(),
    clickId: z.enum(["gclid", "fbclid", "msclkid", "ttclid", "li_fat_id"]).optional(),
    name: z
      .string()
      .max(64)
      .regex(/^[\w .:-]+$/)
      .optional(),
    props: propsSchema.optional(),
    durationMs: z.number().int().min(0).max(86_400_000).optional(),
    userId: z.string().max(128).optional(),
  })
  .strip()
  .superRefine((payload, context) => {
    const invalidFor = (field: keyof typeof payload, allowedType: typeof payload.type) => {
      if (payload[field] !== undefined && payload.type !== allowedType) {
        context.addIssue({
          code: "custom",
          path: [field],
          message: `Field only applies to ${allowedType}`,
        });
      }
    };

    if (payload.type === "custom" && payload.name === undefined) {
      context.addIssue({ code: "custom", path: ["name"], message: "Custom events require a name" });
    }

    invalidFor("name", "custom");
    invalidFor("props", "custom");
    invalidFor("title", "pageview");
    invalidFor("durationMs", "engagement");
    invalidFor("userId", "identify");
    invalidFor("utm", "pageview");
    invalidFor("clickId", "pageview");

    if (payload.referrer) {
      try {
        if (new URL(payload.referrer).hostname.toLowerCase() === payload.hostname) {
          context.addIssue({
            code: "custom",
            path: ["referrer"],
            message: "Same-host referrers are omitted",
          });
        }
      } catch {
        // The field-level schema already reports malformed referrer URLs.
      }
    }
  });

export type TrailPayload = z.infer<typeof trailPayloadSchema>;

/** Enriched queue data intentionally contains neither the request IP nor the raw user agent. */
export type QueueMessage = TrailPayload & {
  eventId: string;
  ts: string;
  country?: string;
  region?: string;
  city?: string;
  referrerHost?: string;
  device: "mobile" | "tablet" | "desktop";
  browser?: string;
  os?: string;
};
