"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { checkPostcode, type HomeServiceQuote } from "@/app/(site)/actions";
import { formatPence } from "@/domain/money";
import { attempt } from "../attempt";
import { Button } from "../ui/button";
import { Field, Input } from "../ui/form";
import { Notice } from "../ui/primitives";
import { EnquiryForm } from "./enquiry-form";

/** Postcode → zone and travel fee. Used on the Home Service page and in the booking flow. */
export function PostcodeCheck({
  servicePence,
  initial,
  initialPostcode,
  onResult,
  autoFocus,
}: {
  autoFocus?: boolean;
  servicePence?: number;
  initial?: HomeServiceQuote | null;
  /** A postcode the visitor already gave (e.g. on the home service page); it is checked straight away. */
  initialPostcode?: string;
  onResult?: (quote: HomeServiceQuote | null, postcode: string) => void;
}) {
  const [postcode, setPostcode] = useState(initial?.postcode ?? initialPostcode ?? "");
  const [quote, setQuote] = useState<HomeServiceQuote | null>(initial ?? null);
  const [error, setError] = useState<{ code: string; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const check = () =>
    startTransition(async () => {
      const result = await attempt(() => checkPostcode(postcode, servicePence));
      if (!result) return;
      setQuote(result.ok ? result.value : null);
      setError(result.ok ? null : { code: result.error, message: result.message });
      onResult?.(result.ok ? result.value : null, postcode);
    });

  // Check a handed-over postcode once, so the visitor doesn't have to press Check again.
  const autoChecked = useRef(false);
  useEffect(() => {
    if (autoChecked.current || initial || !initialPostcode) return;
    autoChecked.current = true;
    check();
  });

  return (
    <div className="space-y-3">
      <Field label="Your postcode">
        <span className="flex gap-2">
          <Input
            value={postcode}
            onChange={(e) => setPostcode(e.target.value.toUpperCase())}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              check();
            }}
            placeholder="e.g. DE22 1AB"
            autoComplete="postal-code"
            autoFocus={autoFocus}
          />
          <Button type="button" onClick={check} disabled={pending || postcode.trim().length < 5}>
            {pending ? "Checking…" : "Check"}
          </Button>
        </span>
      </Field>
      {quote && (
        <Notice tone="success">
          Good news, we cover {quote.postcode}. Travel is <strong>{formatPence(quote.feePence)}</strong>
          {quote.model === "mileage" ? ` (about ${quote.miles} miles, there and back)` : ` (${quote.zoneName})`}.
        </Notice>
      )}
      {error && <Notice tone="error">{error.message}</Notice>}
      {error?.code === "outside_area" && <EnquiryForm type="outside_area" postcode={postcode} />}
    </div>
  );
}
