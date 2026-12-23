import type { ReactNode } from "react";

/** Selectable tile used for every choice in the Style Builder. */
export function Choice({
  selected,
  onSelect,
  title,
  detail,
  aside,
  disabled,
  multiple = false,
  className = "",
}: {
  selected: boolean;
  onSelect: () => void;
  title: ReactNode;
  detail?: ReactNode;
  aside?: ReactNode;
  disabled?: boolean;
  /** Shows a checkbox rather than a radio mark, for choices that can be combined. */
  multiple?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onSelect}
      className={`flex min-h-14 w-full items-start gap-3 rounded-card border bg-white px-4 py-3.5 text-left transition disabled:opacity-40 ${
        selected ? "border-coral-dark ring-1 ring-coral-dark" : "border-line hover:border-ink/40"
      } ${className}`}
    >
      <span
        aria-hidden
        className={`mt-px flex size-5 shrink-0 items-center justify-center border transition ${multiple ? "rounded-[5px]" : "rounded-full"} ${
          selected ? "border-coral-dark bg-coral-dark" : "border-ink/30"
        }`}
      >
        {selected &&
          (multiple ? (
            <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2.5 6.2l2.3 2.3 4.7-5" />
            </svg>
          ) : (
            <span className="size-1.5 rounded-full bg-white" />
          ))}
      </span>
      {/* Title and price share the first line; the detail gets the full width beneath. */}
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="font-semibold">{title}</span>
          {aside && <span className="shrink-0 text-sm font-medium whitespace-nowrap tabular-nums">{aside}</span>}
        </span>
        {detail && <span className="mt-1 block text-sm leading-snug text-muted">{detail}</span>}
      </span>
    </button>
  );
}

export function StepHeading({ title, intro }: { title: string; intro?: ReactNode }) {
  return (
    <div className="mb-7">
      <h1 className="text-3xl leading-tight sm:text-4xl">{title}</h1>
      {intro && <p className="mt-2 leading-relaxed text-muted">{intro}</p>}
    </div>
  );
}
