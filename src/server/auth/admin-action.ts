import "server-only";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "./admin";

export interface FormState {
  ok: boolean;
  message: string;
}

/**
 * Turns FormData into a plain object. Dotted names nest ("d1.open" → { d1: { open } }),
 * repeated names become arrays, and ticked checkboxes arrive as "on".
 */
function formToObject(form: FormData): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of new Set(form.keys())) {
    if (key.startsWith("$ACTION")) continue;
    const values = form.getAll(key);
    const path = key.split(".");
    let target = out;
    for (const part of path.slice(0, -1)) target = (target[part] ??= {}) as Record<string, unknown>;
    target[path.at(-1)!] = values.length > 1 ? values : values[0];
  }
  return out;
}

/**
 * Wraps an admin form handler: authorises the owner, validates the form with zod and
 * reports the outcome to `useActionState`. Every admin mutation goes through here.
 */
export function adminAction<S extends z.ZodType>(schema: S, handler: (data: z.output<S>) => Promise<string | void>) {
  return async (_previous: FormState | null, form: FormData): Promise<FormState> => {
    await requireAdmin();
    const parsed = schema.safeParse(formToObject(form));
    if (!parsed.success) return { ok: false, message: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(" · ") };
    try {
      return { ok: true, message: (await handler(parsed.data)) ?? "Saved" };
    } catch (error) {
      unstable_rethrow(error); // let redirect() and notFound() through
      console.error("[admin]", error);
      return { ok: false, message: error instanceof Error ? error.message : "Something went wrong" };
    }
  };
}

/** Shared field parsers for admin forms. */
export const fields = {
  id: z.uuid(),
  pounds: z.coerce.number().min(0).max(10_000).transform((v) => Math.round(v * 100)),
  minutes: z.coerce.number().int().min(0).max(24 * 60),
  count: z.coerce.number().int().min(0).max(1000),
  checkbox: z.preprocess((v) => v === "on" || v === "true", z.boolean()),
  text: z.string().trim().max(2000),
  optionalText: z.string().trim().max(2000).transform((v) => v || null),
};
