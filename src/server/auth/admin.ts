import "server-only";
import { jwtVerify, SignJWT } from "jose";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { TOTP } from "otpauth";
import { env } from "../env";
import { verifyPassword } from "./password";

const COOKIE = "fav_admin";
const SESSION_HOURS = 12;

const key = () => new TextEncoder().encode(env().SESSION_SECRET);

/** Checks email, password and (when configured) the authenticator code. */
export async function verifyAdminLogin(input: { email: string; password: string; code?: string }): Promise<boolean> {
  const { ADMIN_EMAIL, ADMIN_PASSWORD_HASH, ADMIN_TOTP_SECRET } = env();
  const emailOk = input.email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
  const passwordOk = await verifyPassword(input.password, ADMIN_PASSWORD_HASH);
  const codeOk =
    !ADMIN_TOTP_SECRET || new TOTP({ secret: ADMIN_TOTP_SECRET }).validate({ token: (input.code ?? "").replace(/\s/g, ""), window: 1 }) !== null;
  return emailOk && passwordOk && codeOk;
}

export const totpRequired = () => Boolean(env().ADMIN_TOTP_SECRET);

export async function startAdminSession() {
  const token = await new SignJWT({ role: "owner" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_HOURS}h`)
    .sign(key());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: env().NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
}

export async function endAdminSession() {
  (await cookies()).delete(COOKIE);
}

async function isAdmin(): Promise<boolean> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return false;
  await io(); // the token's expiry is checked against the current time
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    return payload.role === "owner";
  } catch {
    return false;
  }
}

/** Gate for every admin page and action; rendering alone is never treated as authorisation. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
