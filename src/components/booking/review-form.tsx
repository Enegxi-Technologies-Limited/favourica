"use client";

import { startTransition, useActionState, useState } from "react";
import type { Result } from "@/domain/result";
import { attempt } from "../attempt";
import { Button } from "../ui/button";
import { Notice } from "../ui/primitives";

const WORDS = ["", "Poor", "Not great", "Good", "Really good", "Loved it"];
const STAR = "M10 1.8 12.5 7l5.7.8-4.1 4 1 5.7L10 14.8l-5.1 2.7 1-5.7-4.1-4L7.5 7Z";

/** Big tappable stars plus a text box; the client's review for one finished booking. */
export function ReviewForm({ action }: { action: (previous: Result<true> | null, form: FormData) => Promise<Result<true>> }) {
  const [state, formAction, pending] = useActionState(
    async (previous: Result<true> | null, form: FormData) => (await attempt(() => action(previous, form))) ?? null,
    null,
  );
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const shown = hover || rating;

  if (state?.ok) {
    return <Notice tone="success">Thank you! Your review means a lot to us.</Notice>;
  }

  return (
    <form
      // Not `action`, which would clear the review they wrote when the request fails.
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        startTransition(() => formAction(form));
      }}
      className="space-y-6"
    >
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">How was your appointment?</legend>
        <div className="flex items-center gap-4">
          <div className="flex" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className="cursor-pointer p-1 has-focus-visible:rounded-md has-focus-visible:ring-2 has-focus-visible:ring-ink" onMouseEnter={() => setHover(n)}>
                <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" aria-label={`${n} out of 5 stars`} />
                <svg aria-hidden viewBox="0 0 20 20" className={`size-9 transition-colors ${n <= shown ? "fill-amber-500" : "fill-ink/15"}`}>
                  <path d={STAR} />
                </svg>
              </label>
            ))}
          </div>
          <span aria-live="polite" className="text-sm font-medium text-muted">
            {WORDS[shown]}
          </span>
        </div>
      </fieldset>

      <label className="block space-y-1.5">
        <span className="text-sm font-semibold">Tell us about it</span>
        <textarea
          name="body"
          required
          maxLength={2000}
          rows={5}
          placeholder="How did your braids turn out? How was the appointment?"
          className="w-full rounded-[0.625rem] border border-line bg-white px-3.5 py-3 text-base placeholder:text-muted/70 hover:border-clay focus:border-ink focus:ring-1 focus:ring-ink focus:outline-none"
        />
        <span className="block text-xs text-muted">We may show it on our website with your first name and last initial.</span>
      </label>

      {state && !state.ok && <Notice tone="error">{state.message}</Notice>}

      <Button type="submit" disabled={pending || !rating} className="w-full sm:w-auto">
        {pending ? "Sending…" : "Send review"}
      </Button>
    </form>
  );
}
