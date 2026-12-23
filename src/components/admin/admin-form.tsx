"use client";

import { useActionState, useEffect, useState, type ReactNode } from "react";
import type { FormState } from "@/server/auth/admin-action";
import { attempt } from "../attempt";
import { Button } from "../ui/button";

export type AdminAction = (previous: FormState | null, form: FormData) => Promise<FormState>;

/**
 * Form bound to an admin server action, with pending state and an inline result message.
 *
 * `trackChanges`: the Save button only appears once something in the form is edited, so on a page of
 * many small forms the owner can see at a glance what still needs saving (and is warned before leaving).
 * `layout="row"`: the button and message become items of the form's own grid/flex layout, for table rows.
 */
export function AdminForm({
  action,
  children,
  submitLabel = "Save",
  variant = "primary",
  className = "",
  confirm,
  trackChanges = false,
  layout = "stack",
}: {
  action: AdminAction;
  children?: ReactNode;
  submitLabel?: string;
  variant?: "primary" | "secondary" | "danger";
  className?: string;
  confirm?: string;
  trackChanges?: boolean;
  layout?: "stack" | "row";
}) {
  const [state, formAction, pending] = useActionState(
    async (previous: FormState | null, form: FormData): Promise<FormState> =>
      (await attempt(() => action(previous, form))) ?? { ok: false, message: "That didn't go through" },
    null,
  );
  const [dirty, setDirty] = useState(false);
  // A successful save makes the form clean again.
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state?.ok) setDirty(false);
  }

  const unsaved = trackChanges && dirty;
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  const idle = trackChanges && !dirty;
  // In a row the outcome of a save is the button itself ("Saved"); only problems need words.
  const message = state && !pending && (layout === "stack" || !state.ok) && (
    <span role="status" className={`text-sm ${state.ok ? "text-emerald-700" : "text-coral-dark"} ${layout === "row" ? "col-span-full" : ""}`}>
      {state.message}
    </span>
  );

  return (
    <form
      action={formAction}
      className={`${layout === "stack" ? "space-y-3" : ""} ${className}`}
      onChange={() => trackChanges && setDirty(true)}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {children}
      <div className={layout === "row" ? "contents" : "flex flex-wrap items-center gap-3"}>
        <Button
          type="submit"
          size="sm"
          // Shown only when there's something to save. In a row it keeps its place (so rows don't shift) and
          // reads "Saved ✓" after a save; in a stacked form the result message says so instead.
          variant={idle ? "ghost" : variant}
          disabled={pending || idle}
          className={layout === "row" ? `min-w-20 ${idle && !state?.ok ? "invisible" : ""}` : idle ? "hidden" : ""}
        >
          {pending ? "Saving…" : layout === "row" && idle && state?.ok ? "Saved ✓" : submitLabel}
        </Button>
        {message}
      </div>
    </form>
  );
}
