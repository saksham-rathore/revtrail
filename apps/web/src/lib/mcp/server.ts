import { createMcpHandler as createMcpHttpHandler } from "mcp-handler";
import { z } from "zod";
import { executeMcpTool, type McpToolContext } from "@/lib/mcp/queries";

const rangeSchema = z.enum(["today", "yesterday", "7d", "30d", "90d"]);
const siteInput = z.object({ site_id: z.string().min(1) });
const siteRangeInput = siteInput.extend({ range: rangeSchema });

function respond(context: McpToolContext, name: string) {
  return async (input: Record<string, unknown>) => {
    try {
      const result = await executeMcpTool(context, name, input);
      return { content: [{ type: "text" as const, text: JSON.stringify(result) }] };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Revtrail could not complete this request.";
      return { isError: true, content: [{ type: "text" as const, text: message }] };
    }
  };
}

export function createRevtrailMcpHandler(context: McpToolContext) {
  return createMcpHttpHandler(
    (server) => {
      server.registerTool(
        "list_sites",
        {
          description:
            "List the sites this API key can access, with a small indicator for whether analytics events exist.",
          inputSchema: z.object({}),
        },
        respond(context, "list_sites"),
      );

      server.registerTool(
        "create_site",
        {
          description:
            "Create an analytics site. Requires a write key that has access to all sites and respects the account plan's site limit.",
          inputSchema: z.object({
            name: z.string().trim().min(1).max(80),
            domain: z.string().trim().min(1).max(300),
            timezone: z.string().trim().min(1).max(100).optional(),
          }),
        },
        respond(context, "create_site"),
      );

      server.registerTool(
        "get_install_instructions",
        {
          description:
            "Return the exact Revtrail tracking snippet, file and placement for a supported framework, plus custom-event and Dodo checkout examples.",
          inputSchema: siteInput.extend({
            framework: z.enum([
              "html",
              "nextjs-app",
              "nextjs-pages",
              "react-vite",
              "astro",
              "vue",
              "nuxt",
              "sveltekit",
              "wordpress",
              "other",
            ]),
          }),
        },
        respond(context, "get_install_instructions"),
      );

      server.registerTool(
        "verify_install",
        {
          description:
            "Poll for a pageview from this site for up to 30 seconds and return a useful troubleshooting hint if none arrives.",
          inputSchema: siteInput.extend({
            wait_seconds: z.number().int().min(0).max(30).optional(),
          }),
        },
        respond(context, "verify_install"),
      );

      server.registerTool(
        "verify_event",
        {
          description:
            "Poll for a named custom event for up to 30 seconds and report whether Revtrail received it.",
          inputSchema: siteInput.extend({
            name: z.string().trim().min(1).max(64),
            wait_seconds: z.number().int().min(0).max(30).optional(),
          }),
        },
        respond(context, "verify_event"),
      );

      server.registerTool(
        "connect_payments",
        {
          description:
            "Prepare Dodo Payments webhook setup for a site. Requires a write key and never accepts or returns a signing secret.",
          inputSchema: siteInput.extend({ provider: z.literal("dodo") }),
        },
        respond(context, "connect_payments"),
      );

      server.registerTool(
        "get_overview",
        {
          description:
            "Return visitor, pageview, session, bounce-rate, and session-duration KPIs with comparison to the previous matching period.",
          inputSchema: siteRangeInput,
        },
        respond(context, "get_overview"),
      );
      server.registerTool(
        "get_sources",
        {
          description:
            "Return the top ten channels, referrers, and UTM sources, mediums, and campaigns for a date range.",
          inputSchema: siteRangeInput,
        },
        respond(context, "get_sources"),
      );
      server.registerTool(
        "get_pages",
        {
          description: "Return top pages, entry pages, and exit pages for a date range.",
          inputSchema: siteRangeInput,
        },
        respond(context, "get_pages"),
      );
      server.registerTool(
        "get_events",
        {
          description:
            "Return the top custom events, unique visitors, conversion rates, and change from the previous matching period.",
          inputSchema: siteRangeInput,
        },
        respond(context, "get_events"),
      );
      server.registerTool(
        "get_revenue",
        {
          description:
            "Return attributed revenue totals, top sources, payment counts, and paying visitor counts for a date range.",
          inputSchema: siteRangeInput,
        },
        respond(context, "get_revenue"),
      );
      server.registerTool(
        "compare_periods",
        {
          description:
            "Compare key analytics KPIs in a date range with the previous matching period.",
          inputSchema: siteRangeInput,
        },
        respond(context, "compare_periods"),
      );
      server.registerTool(
        "get_realtime",
        {
          description:
            "Return a compact live snapshot with online visitors, recent pageviews, top pages, sources, and recent event summaries.",
          inputSchema: siteRangeInput,
        },
        respond(context, "get_realtime"),
      );
    },
    {
      serverInfo: { name: "revtrail", version: "1.0.0" },
      instructions:
        "Revtrail MCP exposes analytics and a small set of site setup tools. Use only sites returned by list_sites. Write tools require a write-scoped API key. No delete, billing, or account-settings tools are available.",
    },
  );
}
