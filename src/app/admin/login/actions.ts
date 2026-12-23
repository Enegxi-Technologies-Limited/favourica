"use server";

import { redirect } from "next/navigation";
import { endAdminSession, startAdminSession, verifyAdminLogin } from "@/server/auth/admin";

export async function login(_previous: string | null, form: FormData): Promise<string | null> {
  const ok = await verifyAdminLogin({
    email: String(form.get("email") ?? ""),
    password: String(form.get("password") ?? ""),
    code: String(form.get("code") ?? ""),
  });
  if (!ok) {
    // Slow down guessing without revealing which field was wrong.
    await new Promise((resolve) => setTimeout(resolve, 800));
    return "Those details don't match.";
  }
  await startAdminSession();
  redirect("/admin");
}

export async function logout() {
  await endAdminSession();
  redirect("/admin/login");
}
