import "server-only";
import { z } from "zod";

const optional = z
  .string()
  .optional()
  .transform((v) => v || undefined);

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1),
  DATABASE_POOL_MAX: z.coerce.number().int().positive().default(5),
  APP_URL: z.url().default("http://localhost:3000"),

  /** Signs admin sessions. Generate with `openssl rand -base64 32`. */
  SESSION_SECRET: z.string().min(32),
  ADMIN_EMAIL: z.email(),
  /** scrypt hash from `npm run admin:hash-password`. */
  ADMIN_PASSWORD_HASH: z.string().min(1),
  /** Base32 TOTP secret; when set, admin login also requires an authenticator code. */
  ADMIN_TOTP_SECRET: optional,

  /** Bearer token the scheduler must send to /api/jobs/run. */
  JOBS_SECRET: z.string().min(16),

  STRIPE_SECRET_KEY: optional,
  STRIPE_WEBHOOK_SECRET: optional,
  /** SMTP server for outgoing email (Google Workspace, Microsoft 365, Zoho, your host's mail, etc). */
  SMTP_HOST: optional,
  /** 587 (STARTTLS, the usual choice) or 465 (TLS from the start). */
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: optional,
  SMTP_PASSWORD: optional,
  /** Alternative to SMTP: a Resend API key. SMTP wins when both are set. */
  RESEND_API_KEY: optional,
  EMAIL_FROM: z.string().default("Favourica Hair & Beauty <bookings@example.com>"),
  OWNER_EMAIL: z.email(),
  TWILIO_ACCOUNT_SID: optional,
  TWILIO_AUTH_TOKEN: optional,
  TWILIO_FROM: optional,
  GOOGLE_MAPS_API_KEY: optional,
});

export type Env = z.infer<typeof schema>;

/** Hosting dashboards keep the quotes from a pasted .env line as part of the value; .env files drop them. */
const unquote = (value: string | undefined) => value?.trim().replace(/^(["'])(.*)\1$/, "$2");

let cached: Env | undefined;

/** Validated lazily so a missing variable fails loudly at first use with a readable message. */
export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(Object.fromEntries(Object.entries(process.env).map(([name, value]) => [name, unquote(value)])));
  if (!parsed.success) {
    throw new Error(`Invalid environment:\n${z.prettifyError(parsed.error)}`);
  }
  cached = parsed.data;
  return cached;
}
