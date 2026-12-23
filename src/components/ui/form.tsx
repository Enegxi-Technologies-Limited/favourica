import type { ComponentProps, ReactNode } from "react";

const control =
  "w-full rounded-[0.625rem] border border-line bg-white px-3.5 py-3 text-base text-ink transition-colors placeholder:text-muted/70 hover:border-clay focus:border-ink focus:ring-1 focus:ring-ink focus:outline-none aria-invalid:border-coral-dark sm:text-sm";

/**
 * A labelled control. An `error` replaces the hint; mark the control itself with `aria-invalid` too.
 * Pass `htmlFor` when the field holds more than one control (the label otherwise points at the first).
 */
export function Field({ label, hint, error, htmlFor, children }: { label: string; hint?: ReactNode; error?: string; htmlFor?: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="block space-y-1.5">
      <span className="text-sm font-semibold">{label}</span>
      {children}
      {error ? (
        <span role="alert" className="block text-xs font-medium text-coral-dark">
          {error}
        </span>
      ) : (
        hint && <span className="block text-xs text-muted">{hint}</span>
      )}
    </label>
  );
}

export const Input = ({ className = "", ...props }: ComponentProps<"input">) => <input className={`${control} ${className}`} {...props} />;

export const Textarea = ({ className = "", ...props }: ComponentProps<"textarea">) => (
  <textarea className={`${control} min-h-24 ${className}`} {...props} />
);

export const Select = ({ className = "", ...props }: ComponentProps<"select">) => <select className={`${control} ${className}`} {...props} />;

export function Checkbox({ label, ...props }: { label: ReactNode } & Omit<ComponentProps<"input">, "type">) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1 text-sm leading-relaxed">
      <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-coral-dark" {...props} />
      <span>{label}</span>
    </label>
  );
}

/** A small set of radio options shown as pills, for choices that fit on one line. */
export function ChoicePills({ legend, name, options, defaultValue }: { legend: string; name: string; options: { value: string; label: string }[]; defaultValue?: string }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o.value}
            className="inline-flex h-10 cursor-pointer items-center rounded-control border border-line px-4 text-sm font-medium transition hover:border-ink/40 has-checked:border-ink has-checked:bg-ink has-checked:text-paper has-focus-visible:ring-2 has-focus-visible:ring-ink has-focus-visible:ring-offset-2"
          >
            <input type="radio" name={name} value={o.value} defaultChecked={o.value === defaultValue} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
