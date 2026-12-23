"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { normaliseInstagram, normalisePhone } from "@/domain/contact";
import { fail, ok, type Result } from "@/domain/result";
import { requireClient, saveClientProfile, sendLoginCode, signOutClient, verifyLoginCode } from "@/server/auth/client";

const email = z.email("Please enter a valid email address.").max(254);

/** Only ever send people back somewhere on this site. */
const safeNext = (next: string | undefined) => (next && next.startsWith("/") && !next.startsWith("//") ? next : "/account");

export async function sendCodeAction(rawEmail: string): Promise<Result<{ email: string }>> {
  const parsed = email.safeParse(rawEmail.trim());
  if (!parsed.success) return fail("invalid", parsed.error.issues[0]?.message ?? "Please enter a valid email address.");
  return sendLoginCode(parsed.data);
}

export async function verifyCodeAction(rawEmail: string, code: string, next?: string): Promise<Result<true>> {
  const parsed = z.object({ email, code: z.string().max(20) }).safeParse({ email: rawEmail.trim(), code });
  if (!parsed.success) return fail("invalid", "Please check the code.");
  const result = await verifyLoginCode(parsed.data.email, parsed.data.code);
  if (!result.ok) {
    await new Promise((resolve) => setTimeout(resolve, 400)); // slows down guessing a little more
    return result;
  }
  redirect(safeNext(next));
}

export async function signOutAction() {
  await signOutClient();
  redirect("/");
}

const profile = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(100),
  phone: z.string().max(30).transform((v, ctx) => {
    const e164 = normalisePhone(v);
    if (!e164) ctx.addIssue({ code: "custom", message: "Please enter a valid mobile number." });
    return e164 ?? "";
  }),
  instagram: z.string().max(60).transform((v) => (v.trim() ? normaliseInstagram(v) : null)),
  smsOptIn: z.boolean(),
});

/** Saves the signed-in client's details; their next booking is filled in with them. */
export async function updateProfileAction(input: z.input<typeof profile>): Promise<Result<true>> {
  const session = await requireClient("/account/profile");
  const parsed = profile.safeParse(input);
  if (!parsed.success) return fail("invalid", parsed.error.issues[0]?.message ?? "Please check your details.");
  await saveClientProfile(session.email, parsed.data);
  return ok(true);
}
