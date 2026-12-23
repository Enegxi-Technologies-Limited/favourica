"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { attempt } from "@/components/attempt";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { Notice } from "@/components/ui/primitives";
import { sendCodeAction, verifyCodeAction } from "../actions";

const RESEND_SECONDS = 30;

/** Email, then the six-digit code we send to it. No passwords. */
export function SignInForm({ next }: { next?: string }) {
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const send = (address: string) =>
    startTransition(async () => {
      setError(null);
      const result = await attempt(() => sendCodeAction(address));
      if (!result) return;
      if (result.ok) setSentTo(result.value.email);
      else setError(result.message);
    });

  if (sentTo)
    return (
      <CodeStep
        email={sentTo}
        next={next}
        resending={pending}
        resendError={error}
        onResend={() => send(sentTo)}
        onChangeEmail={() => {
          setSentTo(null);
          setError(null);
        }}
      />
    );

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        send(email);
      }}
    >
      <Field label="Email address" hint="The one you booked with.">
        <Input type="email" name="email" autoComplete="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      {error && <Notice tone="error">{error}</Notice>}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Sending…" : "Email me a code"}
      </Button>
    </form>
  );
}

function CodeStep({
  email,
  next,
  resending,
  resendError,
  onResend,
  onChangeEmail,
}: {
  email: string;
  next?: string;
  resending: boolean;
  resendError: string | null;
  onResend: () => void;
  onChangeEmail: () => void;
}) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checking, startTransition] = useTransition();
  const [wait, setWait] = useState(RESEND_SECONDS);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();

  // Count down to when another code can be sent.
  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const verify = (value: string) =>
    startTransition(async () => {
      setError(null);
      const result = await attempt(() => verifyCodeAction(email, value, next));
      // Success redirects, and a failed request has already shown a toast.
      if (result && !result.ok) {
        setError(result.message);
        setCode("");
        input.current?.focus();
      }
    });

  const onCode = (raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, 6);
    setCode(digits);
    if (digits.length === 6 && !checking) verify(digits); // typed or pasted in full: no need to press a button
  };

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (code.length === 6) verify(code);
      }}
    >
      <p className="leading-relaxed text-muted">
        We&apos;ve emailed a 6-digit code to <strong className="font-semibold text-ink">{email}</strong>. It works for 10 minutes.
      </p>
      <div>
        <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
          Your code
        </label>
        <input
          ref={input}
          id={id}
          name="code"
          value={code}
          onChange={(e) => onCode(e.target.value)}
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={6}
          autoFocus
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          placeholder="••••••"
          className="h-16 w-full rounded-card border border-line bg-white text-center font-mono text-3xl tracking-[0.5em] tabular-nums placeholder:text-ink/20 focus:border-ink focus:outline-none aria-invalid:border-coral-dark"
        />
      </div>
      {error && (
        <div id={`${id}-error`}>
          <Notice tone="error">{error}</Notice>
        </div>
      )}
      {resendError && <Notice tone="error">{resendError}</Notice>}
      <Button type="submit" size="lg" className="w-full" disabled={checking || code.length < 6}>
        {checking ? "Checking…" : "Sign in"}
      </Button>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <button type="button" onClick={onChangeEmail} className="min-h-11 font-semibold underline decoration-ink/25 underline-offset-[6px] hover:decoration-current">
          Use a different email
        </button>
        <button
          type="button"
          disabled={wait > 0 || resending}
          onClick={() => {
            onResend();
            setWait(RESEND_SECONDS);
            setCode("");
            setError(null);
          }}
          className="min-h-11 font-semibold underline decoration-ink/25 underline-offset-[6px] hover:decoration-current disabled:text-muted disabled:no-underline"
        >
          {resending ? "Sending…" : wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}
        </button>
      </div>
    </form>
  );
}
