import { Resend } from "resend";
import { getEnv } from "./env";

export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

function extractLink(message: string) {
  return message.match(/https?:\/\/[^\s"'<>]+/)?.[0]?.replace(/[),.;]+$/, "");
}

export async function sendEmail({ to, subject, html, text }: EmailMessage) {
  const env = getEnv();

  if (!env.RESEND_API_KEY) {
    if (process.env.NODE_ENV !== "production") {
      const link = extractLink(text) ?? extractLink(html);
      console.info(`[email:dev] ${subject}${link ? ` — ${link}` : ""}`);
      return;
    }

    throw new Error("RESEND_API_KEY is required to send email in production.");
  }

  if (!env.EMAIL_FROM) {
    throw new Error("EMAIL_FROM is required when RESEND_API_KEY is configured.");
  }

  const { error } = await new Resend(env.RESEND_API_KEY).emails.send({
    from: env.EMAIL_FROM,
    to,
    subject,
    html,
    text,
  });

  if (error) {
    throw new Error(`Resend could not send email: ${error.message}`);
  }
}
