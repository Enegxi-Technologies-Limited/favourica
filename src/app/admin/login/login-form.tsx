"use client";

import { useActionState } from "react";
import { attempt } from "@/components/attempt";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { Notice } from "@/components/ui/primitives";
import { login } from "./actions";

export function LoginForm({ needsCode }: { needsCode: boolean }) {
  const [error, action, pending] = useActionState(
    async (previous: string | null, form: FormData) => (await attempt(() => login(previous, form))) ?? null,
    null,
  );
  return (
    <form action={action} className="space-y-4">
      <Field label="Email"><Input name="email" type="email" autoComplete="username" required /></Field>
      <Field label="Password"><Input name="password" type="password" autoComplete="current-password" required /></Field>
      {needsCode && (
        <Field label="Authenticator code"><Input name="code" inputMode="numeric" autoComplete="one-time-code" required /></Field>
      )}
      {error && <Notice tone="error">{error}</Notice>}
      <Button type="submit" disabled={pending} className="w-full">{pending ? "Signing in…" : "Sign in"}</Button>
    </form>
  );
}
