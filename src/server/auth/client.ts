import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { and, count, desc, eq, gt, isNull, lt, sql } from "drizzle-orm";
import { jwtVerify, SignJWT } from "jose";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { normaliseEmail } from "@/domain/contact";
import { fail, ok, type Result } from "@/domain/result";
import { db, schema } from "../db";
import { env } from "../env";
import { sendEmail } from "../integrations/notify";
import { renderEmail } from "../messages/email-layout";

// Clients sign in with their email alone: we email a six-digit code, they type it in, and a signed
// cookie keeps them signed in. Bookings belong to whoever holds the email address they were made with.

const COOKIE = "fav_client";
const SESSION_DAYS = 30;
const AUDIENCE = "client";
const CODE_MINUTES = 10;
const MAX_ATTEMPTS = 5;
/** Codes one email address can be sent in a window, so the form can't be used to flood an inbox. */
const MAX_CODES = 5;
const CODES_WINDOW_MINUTES = 30;

const { loginCodes } = schema;
const key = () => new TextEncoder().encode(env().SESSION_SECRET);

/** Keyed hash of the code, bound to the email, so a leaked table reveals nothing usable. */
const hashCode = (email: string, code: string) => createHmac("sha256", env().SESSION_SECRET).update(`${email}:${code}`).digest("hex");

const sameHash = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Emails a fresh sign-in code; any earlier code for this address stops working. */
export async function sendLoginCode(rawEmail: string): Promise<Result<{ email: string }>> {
  const email = normaliseEmail(rawEmail);
  const since = new Date(Date.now() - CODES_WINDOW_MINUTES * 60_000);
  const [{ sent }] = await db
    .select({ sent: count() })
    .from(loginCodes)
    .where(and(eq(loginCodes.email, email), gt(loginCodes.createdAt, since)));
  if (sent >= MAX_CODES) return fail("rate_limited", "We've sent a few codes already. Please check your inbox, or try again in a little while.");

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const id = await db.transaction(async (tx) => {
    await tx
      .update(loginCodes)
      .set({ usedAt: new Date() })
      .where(and(eq(loginCodes.email, email), isNull(loginCodes.usedAt)));
    const [created] = await tx
      .insert(loginCodes)
      .values({ email, codeHash: hashCode(email, code), expiresAt: new Date(Date.now() + CODE_MINUTES * 60_000) })
      .returning({ id: loginCodes.id });
    return created.id;
  });

  try {
    await sendEmail(
      renderEmail(email, `${code} is your Favourica sign-in code`, "Your sign-in code", [
        { p: "Enter this code to see and manage your bookings:" },
        { code },
        { p: `It works for ${CODE_MINUTES} minutes. If you didn't ask for it, you can ignore this email.` },
      ]),
    );
  } catch (error) {
    console.error("[login code email]", error);
    await db.delete(loginCodes).where(eq(loginCodes.id, id)); // never arrived, so it mustn't count towards the limit
    return fail("email_failed", "Sorry, we couldn't send your code just now. Please try again in a few minutes.");
  }
  return ok({ email });
}

/** Checks the code and, if it's right, signs the client in. */
export async function verifyLoginCode(rawEmail: string, rawCode: string): Promise<Result<true>> {
  const email = normaliseEmail(rawEmail);
  const code = rawCode.replace(/\D/g, "");
  const [latest] = await db
    .select()
    .from(loginCodes)
    .where(and(eq(loginCodes.email, email), isNull(loginCodes.usedAt)))
    .orderBy(desc(loginCodes.createdAt))
    .limit(1);

  if (!latest || latest.expiresAt < new Date()) return fail("expired", "That code has expired. Send yourself a new one.");
  if (latest.attempts >= MAX_ATTEMPTS) return fail("locked", "Too many tries. Send yourself a new code.");

  if (code.length !== 6 || !sameHash(latest.codeHash, hashCode(email, code))) {
    await db
      .update(loginCodes)
      .set({ attempts: sql`${loginCodes.attempts} + 1` })
      .where(eq(loginCodes.id, latest.id));
    return fail("wrong_code", latest.attempts + 1 >= MAX_ATTEMPTS ? "Too many tries. Send yourself a new code." : "That code isn't right. Check the email and try again.");
  }

  // Used once only: a second request racing with the same code finds it already spent.
  const [claimed] = await db
    .update(loginCodes)
    .set({ usedAt: new Date() })
    .where(and(eq(loginCodes.id, latest.id), isNull(loginCodes.usedAt)))
    .returning({ id: loginCodes.id });
  if (!claimed) return fail("expired", "That code has already been used. Send yourself a new one.");

  const token = await new SignJWT({ email })
    .setProtectedHeader({ alg: "HS256" })
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(key());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: env().NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
  return ok(true);
}

/** Deletes spent and expired sign-in codes once they're a day old; run by the jobs worker. */
export async function pruneLoginCodes(): Promise<number> {
  const deleted = await db
    .delete(loginCodes)
    .where(lt(loginCodes.createdAt, new Date(Date.now() - 86_400_000)))
    .returning({ id: loginCodes.id });
  return deleted.length;
}

/** The signed-in client's email, or null. */
export async function clientSession(): Promise<{ email: string } | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  await io(); // the token's expiry is checked against the current time
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"], audience: AUDIENCE });
    return typeof payload.email === "string" ? { email: payload.email } : null;
  } catch {
    return null;
  }
}

/** For account pages: the signed-in client, or off to sign in and back here afterwards. */
export async function requireClient(returnTo: string): Promise<{ email: string }> {
  const session = await clientSession();
  if (!session) redirect(`/account/login?next=${encodeURIComponent(returnTo)}`);
  return session;
}

/** Saves the details a signed-in client edits on their profile (the same record their bookings use). */
export async function saveClientProfile(email: string, profile: { name: string; phone: string; instagram: string | null; smsOptIn: boolean }) {
  await db
    .insert(schema.clients)
    .values({ email, ...profile })
    .onConflictDoUpdate({ target: schema.clients.email, set: profile });
}

export async function signOutClient() {
  (await cookies()).delete(COOKIE);
}
