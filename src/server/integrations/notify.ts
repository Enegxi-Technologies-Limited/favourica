import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { env } from "../env";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

let smtp: Transporter | undefined;

/** One pooled connection, reused across emails so a burst of reminders doesn't log in each time. */
function smtpTransport(): Transporter {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD } = env();
  smtp ??= nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465, // 465 is TLS from the start; 587 upgrades with STARTTLS
    requireTLS: SMTP_PORT !== 465 && SMTP_PORT !== 25,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASSWORD } : undefined,
    pool: true,
    maxConnections: 3,
    connectionTimeout: 15_000,
    socketTimeout: 30_000,
  });
  return smtp;
}

/**
 * Transactional email over SMTP when SMTP_HOST is set, otherwise Resend when RESEND_API_KEY is
 * set; logged to the console when neither is configured.
 */
export async function sendEmail(message: EmailMessage): Promise<void> {
  const { SMTP_HOST, RESEND_API_KEY, EMAIL_FROM } = env();
  if (SMTP_HOST) {
    await smtpTransport().sendMail({ from: EMAIL_FROM, ...message });
    return;
  }
  if (!RESEND_API_KEY) {
    console.info(`[email:dev] to=${message.to} subject="${message.subject}"\n${message.text}\n`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: EMAIL_FROM, ...message }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
}

/** SMS via Twilio; logged to the console when Twilio is not configured. */
export async function sendSms(to: string, body: string): Promise<void> {
  const { TWILIO_ACCOUNT_SID: sid, TWILIO_AUTH_TOKEN: token, TWILIO_FROM: from } = env();
  if (!sid || !token || !from) {
    console.info(`[sms:dev] to=${to}\n${body}\n`);
    return;
  }
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: "POST",
    headers: {
      authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ To: to, From: from, Body: body }),
  });
  if (!res.ok) throw new Error(`Twilio ${res.status}: ${await res.text()}`);
}
