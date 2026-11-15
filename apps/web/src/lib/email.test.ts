import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  env: {
    RESEND_API_KEY: undefined as string | undefined,
    EMAIL_FROM: undefined as string | undefined,
  },
  resendSend: vi.fn(),
}));

vi.mock("./env", () => ({ getEnv: () => mocks.env }));
vi.mock("resend", () => ({
  Resend: class {
    emails = { send: mocks.resendSend };
  },
}));

import { sendEmail } from "./email";

describe("sendEmail", () => {
  beforeEach(() => {
    mocks.env.RESEND_API_KEY = undefined;
    mocks.env.EMAIL_FROM = undefined;
    mocks.resendSend.mockClear();
    mocks.resendSend.mockResolvedValue({ data: { id: "email-id" }, error: null });
    vi.stubEnv("NODE_ENV", "development");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("logs the subject and link in development without Resend", async () => {
    const log = vi.spyOn(console, "info").mockImplementation(() => {});

    await sendEmail({
      to: "person@example.com",
      subject: "Verify your email",
      html: '<a href="https://example.test/verify?token=abc">Verify</a>',
      text: "Verify your email: https://example.test/verify?token=abc",
    });

    expect(log).toHaveBeenCalledWith(
      "[email:dev] Verify your email — https://example.test/verify?token=abc",
    );
    expect(mocks.resendSend).not.toHaveBeenCalled();
  });

  it("throws a clear error in production without an API key", async () => {
    mocks.env.EMAIL_FROM = "Revtrail <hello@revtrail.example>";
    vi.stubEnv("NODE_ENV", "production");

    await expect(
      sendEmail({ to: "person@example.com", subject: "Reset", html: "", text: "" }),
    ).rejects.toThrow("RESEND_API_KEY is required to send email in production.");
  });
});
