"use client";

import { useId, useState, useTransition } from "react";
import { submitEnquiry } from "@/app/(site)/actions";
import { attempt } from "../attempt";
import { Button } from "../ui/button";
import { Field, Input, Textarea } from "../ui/form";
import { emptyPhone, PhoneInput, phoneToE164 } from "../ui/phone-input";
import { Notice } from "../ui/primitives";

/** Quote request for custom styles, or home service outside the area. */
export function EnquiryForm({ type, postcode }: { type: "custom_style" | "outside_area"; postcode?: string }) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [phone, setPhone] = useState(emptyPhone);
  const phoneId = useId();

  if (result?.ok) return <Notice tone="success">{result.message}</Notice>;

  const submit = (form: FormData) =>
    startTransition(async () => {
      const response = await attempt(() => submitEnquiry({
        type,
        name: String(form.get("name")),
        email: String(form.get("email")),
        phone: phoneToE164(phone) ?? phone.number,
        postcode: postcode ?? (String(form.get("postcode") ?? "") || undefined),
        message: String(form.get("message")),
      }));
      if (!response) return;
      setResult(response.ok ? { ok: true, message: "Thanks! We'll be in touch within 24 hours." } : { ok: false, message: response.message });
    });

  return (
    <form
      // Not `action`, which would clear what they typed when the request fails.
      onSubmit={(e) => {
        e.preventDefault();
        submit(new FormData(e.currentTarget));
      }}
      className="space-y-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name"><Input name="name" required autoComplete="name" /></Field>
        <Field label="Mobile" htmlFor={phoneId}><PhoneInput id={phoneId} required value={phone} onChange={setPhone} /></Field>
        <Field label="Email"><Input name="email" required type="email" autoComplete="email" /></Field>
        {type === "outside_area" && !postcode && (
          <Field label="Postcode"><Input name="postcode" autoComplete="postal-code" /></Field>
        )}
      </div>
      <Field label={type === "custom_style" ? "Describe the style (link an inspiration photo if you have one)" : "What would you like and when?"}>
        <Textarea name="message" required minLength={10} />
      </Field>
      <p className="text-xs text-muted">
        We use your details only to reply to this request. See our{" "}
        <a href="/privacy" target="_blank" className="underline underline-offset-4">
          privacy policy
        </a>
        .
      </p>
      {result && <Notice tone="error">{result.message}</Notice>}
      <Button type="submit" disabled={pending}>{pending ? "Sending…" : "Send request"}</Button>
    </form>
  );
}
