import { readFile, stat } from "node:fs/promises";
import { type Browser, type BrowserContext, expect, type Page, test } from "@playwright/test";
import { Webhook } from "../apps/web/node_modules/standardwebhooks/dist/index.js";

const baseUrl = `http://localhost:${process.env.E2E_WEB_PORT ?? "3300"}`;
const trackerUrl = `http://localhost:${process.env.E2E_TRACKER_PORT ?? "8878"}`;
const authEmailEnabled = process.env.E2E_AUTH_EMAIL_ENABLED !== "false";
const testUserAgent =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
let ownerSiteId = "";

test.use({ userAgent: testUserAgent });

async function verificationLinkSince(offset: number): Promise<string> {
  const logPath = process.env.E2E_SERVER_LOG_PATH;
  if (!logPath) throw new Error("The E2E server log path was not configured.");
  let found = "";
  await expect
    .poll(
      async () => {
        const log = await readFile(logPath, "utf8");
        found =
          log
            .slice(offset)
            .match(/http:\/\/localhost:\d+\/api\/auth\/verify-email\?[^\s"'<>]+/)?.[0] ?? "";
        return found;
      },
      { timeout: 15_000, intervals: [100, 250, 500] },
    )
    .not.toBe("");
  return found;
}

async function signUp(
  browser: Browser,
  email: string,
): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext({ userAgent: testUserAgent });
  const page = await context.newPage();
  const logPath = process.env.E2E_SERVER_LOG_PATH;
  if (!logPath) throw new Error("The E2E server log path was not configured.");
  const logOffset = (await stat(logPath)).size;

  await page.goto(`${baseUrl}/signup`);
  await expect(page.getByRole("button", { name: /^(GitHub|Google)$/ })).toHaveCount(0);
  await page.getByLabel("Name").fill("E2E Analyst");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("textbox", { name: "Password" }).fill("e2e-password-2026");
  await page.getByRole("button", { name: "Create account" }).click();
  if (authEmailEnabled) {
    await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
    const verificationLink = await verificationLinkSince(logOffset);
    await page.goto(verificationLink);
  }
  await expect(page.getByRole("heading", { name: "Add your website" })).toBeVisible();
  if (!authEmailEnabled) {
    const newLogs = (await readFile(logPath, "utf8")).slice(logOffset);
    expect(newLogs).not.toContain("Verify your Revtrail email");
  }
  return { context, page };
}

test("landing and docs render without browser console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  const landing = await page.goto("/");
  expect(landing?.status()).toBe(200);
  await expect(
    page.getByRole("heading", { name: "See which links bring paying customers" }),
  ).toBeVisible();

  const docs = await page.goto("/docs");
  expect(docs?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Getting started" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("public demo pages render without authentication", async ({ page }) => {
  for (const [path, heading] of [
    ["/demo", "Overview"],
    ["/demo/realtime", "Realtime"],
    ["/demo/sources", "Sources"],
    ["/demo/events", "Events"],
    ["/demo/revenue", "Revenue"],
    ["/demo/settings", "Settings"],
  ]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.getByText("Acme Analytics (demo)", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: heading, exact: true, level: 1 })).toBeVisible();
  }
});

test("signup, tracker installation, delayed payment attribution, and tenant access work end to end", async ({
  browser,
}) => {
  test.setTimeout(75_000);
  const ownerEmail = `owner-${Date.now()}@example.test`;
  const { context: ownerContext, page: ownerPage } = await signUp(browser, ownerEmail);

  await ownerPage.getByLabel("Site name").fill("E2E Local Site");
  await ownerPage.getByLabel("Website domain").fill("localhost");
  const timezone = new Date().getUTCHours() === 23 ? "Pacific/Honolulu" : "UTC";
  await ownerPage.getByLabel("Reporting timezone").fill(timezone);
  await ownerPage.getByRole("button", { name: "Continue to install" }).click();
  await expect(ownerPage).toHaveURL(/\/dashboard\/site_[^/]+\/settings\?welcome=1$/);
  ownerSiteId = new URL(ownerPage.url()).pathname.split("/")[2]!;
  await expect(ownerPage.getByText("Waiting for the first event…")).toBeVisible();

  const dodoSecret = `whsec_${Buffer.from("revtrail-e2e-dodo-secret").toString("base64")}`;
  await ownerPage.getByLabel("Webhook signing secret").fill(dodoSecret);
  await ownerPage.getByRole("button", { name: "Connect Dodo" }).click();
  await expect(ownerPage.getByText("Waiting for first webhook")).toBeVisible();

  const trackedVisitorId = crypto.randomUUID();
  const webhookId = `e2e-payment-${Date.now()}`;
  const paymentId = `pay_${webhookId}`;
  // Set the signed fixture's occurrence time after the visit we are about to collect.
  // This tests arrival order without depending on the local queue flush timing.
  const occurredAt = new Date(Date.now() + 60_000).toISOString();
  const payment = {
    payload_type: "Payment",
    payment_id: paymentId,
    total_amount: 1_299,
    currency: "USD",
    created_at: occurredAt,
    metadata: { revtrail_vid: trackedVisitorId },
    customer: { customer_id: "cus_e2e", email: "customer@example.test", name: "E2E Customer" },
  };
  async function sendWebhook(id: string, type: string, data: object) {
    const time = new Date();
    const body = JSON.stringify({
      business_id: "bus_e2e",
      type,
      timestamp: time.toISOString(),
      data,
    });
    return ownerContext.request.post(`${baseUrl}/api/webhooks/dodo/${ownerSiteId}`, {
      headers: {
        "content-type": "application/json",
        "webhook-id": id,
        "webhook-timestamp": String(Math.floor(time.getTime() / 1_000)),
        "webhook-signature": new Webhook(dodoSecret).sign(id, time, body),
      },
      data: body,
    });
  }
  expect((await sendWebhook(webhookId, "payment.succeeded", payment)).status()).toBe(200);
  const refund = await sendWebhook(`${webhookId}-refund`, "refund.succeeded", {
    payload_type: "Refund",
    refund_id: `ref_${webhookId}`,
    payment_id: paymentId,
    amount: 200,
    currency: "USD",
    created_at: occurredAt,
    customer: payment.customer,
  });
  expect(refund.status()).toBe(200);

  const revenuePage = await ownerContext.newPage();
  await revenuePage.goto(`/dashboard/${ownerSiteId}/revenue?range=7d`);
  const payments = revenuePage.getByRole("region", { name: "Recent payments" });
  await expect(payments.getByText("Unattributed", { exact: true })).toHaveCount(2);

  const trackerPage = await ownerContext.newPage();
  const collectionStatuses: number[] = [];
  trackerPage.on("response", (response) => {
    if (new URL(response.url()).pathname === "/collect") collectionStatuses.push(response.status());
  });
  await trackerPage.goto("/?utm_source=newsletter&utm_medium=email");
  await trackerPage.evaluate((id) => localStorage.setItem("trail_vid", id), trackedVisitorId);
  await trackerPage.evaluate(
    ({ scriptUrl, siteId }) =>
      new Promise<void>((resolve, reject) => {
        const script = document.createElement("script");
        script.src = scriptUrl;
        script.setAttribute("data-site", siteId);
        script.setAttribute("data-allow-localhost", "");
        script.onload = () => resolve();
        script.onerror = () => reject(new Error("The tracker script did not load."));
        document.head.append(script);
      }),
    { scriptUrl: `${trackerUrl}/trail.js`, siteId: ownerSiteId },
  );
  await expect
    .poll(() => collectionStatuses.length, { timeout: 5_000, intervals: [100, 250, 500] })
    .toBeGreaterThan(0);
  expect(collectionStatuses[0]).toBe(202);
  await expect(ownerPage.getByText("Receiving data")).toBeVisible({ timeout: 15_000 });
  const browserVisitorId = await trackerPage.evaluate(() =>
    (
      window as unknown as {
        trail: { visitorId: () => string };
      }
    ).trail.visitorId(),
  );
  expect(browserVisitorId).toBe(trackedVisitorId);

  const overview = await ownerContext.newPage();
  await overview.goto(`/dashboard/${ownerSiteId}`);
  await expect(overview.getByRole("heading", { name: "Overview", level: 1 })).toBeVisible();
  await expect(overview.getByRole("button", { name: /Visitors: 1/ })).toBeVisible();
  await expect(overview.getByText("/", { exact: true })).toBeVisible();

  await trackerPage.evaluate(() => {
    (
      window as unknown as {
        trail: { track: (name: string, props: Record<string, string>) => void };
      }
    ).trail.track("e2e_signup", { plan: "pro", source: "playwright" });
  });
  const eventsPage = await ownerContext.newPage();
  let customEventCount = 0;
  await expect
    .poll(
      async () => {
        await eventsPage.goto(`/dashboard/${ownerSiteId}/events?range=7d`);
        customEventCount = await eventsPage
          .getByRole("link", { name: /^e2e_signup(?:\s|$)/ })
          .count();
        return customEventCount;
      },
      { timeout: 20_000, intervals: [250, 500, 1_000] },
    )
    .toBeGreaterThan(0);
  await eventsPage.goto(`/dashboard/${ownerSiteId}/events?range=7d&event=e2e_signup`);
  await expect(eventsPage.getByRole("heading", { name: "e2e_signup" })).toBeVisible();
  await eventsPage.getByRole("tab", { name: "source" }).click();
  await expect(eventsPage.getByText("playwright", { exact: true })).toBeVisible();

  await revenuePage.reload();
  await expect(payments.getByRole("row")).toHaveCount(3);
  await expect(payments.getByText("Unattributed", { exact: true })).toHaveCount(0);
  const emailRows = payments.getByRole("row").filter({ hasText: "Email" });
  await expect(emailRows.filter({ hasText: "Payment" })).toContainText("$12.99");
  await expect(emailRows.filter({ hasText: "Refund" })).toContainText("$2.00");
  const source = revenuePage.getByRole("region", { name: "Revenue by source" });
  await expect(source.getByText("Email", { exact: true })).toBeVisible();
  await expect(source.getByText("$10.99", { exact: true })).toBeVisible();
  expect((await sendWebhook(webhookId, "payment.succeeded", payment)).status()).toBe(200);
  await revenuePage.reload();
  await expect(payments.getByRole("row")).toHaveCount(3);
  await expect(source.getByText("$10.99", { exact: true })).toBeVisible();

  const campaignsPage = await ownerContext.newPage();
  await campaignsPage.goto(`/dashboard/${ownerSiteId}/sources?range=7d&tab=utm&utm=source`);
  const newsletter = campaignsPage
    .getByRole("region", { name: "UTM report" })
    .getByRole("listitem")
    .filter({ has: campaignsPage.getByText("newsletter", { exact: true }) });
  await expect(newsletter).toContainText("$10.99");

  await ownerPage.goto("/dashboard/account/api-keys");
  await ownerPage.getByLabel("Key name").fill("E2E integration key");
  await ownerPage.getByLabel("Permission").selectOption("write");
  await ownerPage.getByRole("button", { name: "Create API key" }).click();
  await expect(ownerPage.getByRole("heading", { name: "Your key is ready" })).toBeVisible();
  const keyValue = await ownerPage
    .locator("code")
    .filter({ hasText: /^rt_live_/ })
    .textContent();
  expect(keyValue).toMatch(/^rt_live_[A-Za-z0-9]{32}$/);
  const apiKey = keyValue!;

  const rpcHeaders = {
    authorization: `Bearer ${apiKey}`,
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
  };
  const initializeResponse = await ownerContext.request.post(`${baseUrl}/api/mcp`, {
    headers: rpcHeaders,
    data: {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-03-26",
        capabilities: {},
        clientInfo: { name: "revtrail-e2e", version: "1.0.0" },
      },
    },
  });
  expect(initializeResponse.status()).toBe(200);
  const initializeMessage = parseMcpMessage(await initializeResponse.text());
  expect(initializeMessage.result?.serverInfo?.name).toBe("revtrail");

  const siteListResponse = await ownerContext.request.post(`${baseUrl}/api/mcp`, {
    headers: { ...rpcHeaders, "mcp-protocol-version": "2025-03-26" },
    data: {
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: { name: "list_sites", arguments: {} },
    },
  });
  expect(siteListResponse.status()).toBe(200);
  const siteListMessage = parseMcpMessage(await siteListResponse.text());
  const siteList = JSON.parse(siteListMessage.result.content[0].text) as {
    sites: Array<{ id: string }>;
  };
  expect(siteList.sites.map((site) => site.id)).toContain(ownerSiteId);

  const overviewResponse = await ownerContext.request.post(`${baseUrl}/api/mcp`, {
    headers: { ...rpcHeaders, "mcp-protocol-version": "2025-03-26" },
    data: {
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "get_overview", arguments: { site_id: ownerSiteId, range: "7d" } },
    },
  });
  expect(overviewResponse.status()).toBe(200);
  const overviewMessage = parseMcpMessage(await overviewResponse.text());
  const mcpOverview = JSON.parse(overviewMessage.result.content[0].text) as {
    site_id: string;
    metrics: Record<string, unknown>;
  };
  expect(mcpOverview).toMatchObject({ site_id: ownerSiteId });
  expect(mcpOverview.metrics).toHaveProperty("visitors");

  const serverEventResponse = await ownerContext.request.post(`${baseUrl}/api/v1/events`, {
    headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
    data: {
      siteId: ownerSiteId,
      visitorId: trackedVisitorId,
      name: "e2e_server_event",
      props: { source: "api" },
    },
  });
  expect(serverEventResponse.status()).toBe(201);
  await eventsPage.goto(`/dashboard/${ownerSiteId}/events?range=7d`);
  await expect(eventsPage.getByRole("link", { name: /^e2e_server_event(?:\s|$)/ })).toBeVisible();

  const otherEmail = `other-${Date.now()}@example.test`;
  const { context: otherContext, page: otherPage } = await signUp(browser, otherEmail);
  const privateSiteResponse = await otherPage.goto(`/dashboard/${ownerSiteId}`);
  expect(privateSiteResponse?.status()).toBe(404);

  const signinContext = await browser.newContext({ userAgent: testUserAgent });
  const signinPage = await signinContext.newPage();
  await signinPage.goto("/login");
  await expect(signinPage.getByRole("button", { name: /^(GitHub|Google)$/ })).toHaveCount(0);
  await expect(signinPage.getByRole("link", { name: "Forgot password?" })).toHaveCount(
    authEmailEnabled ? 1 : 0,
  );
  await signinPage.getByLabel("Email").fill(ownerEmail);
  await signinPage.getByRole("textbox", { name: "Password" }).fill("e2e-password-2026");
  await signinPage.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(signinPage).toHaveURL(new RegExp(`/dashboard/${ownerSiteId}$`));
  if (!authEmailEnabled) {
    await signinPage.goto("/forgot-password");
    await expect(
      signinPage.getByRole("heading", { name: "Password reset is unavailable" }),
    ).toBeVisible();
  }
  await signinContext.close();

  await otherContext.close();
  await ownerContext.close();
});

function parseMcpMessage(body: string): {
  result: { serverInfo?: { name?: string }; content: Array<{ text: string }> };
  error?: { message?: string };
} {
  const dataLine = body.split(/\r?\n/).find((line) => line.startsWith("data: "));
  return JSON.parse(dataLine ? dataLine.slice("data: ".length) : body);
}
