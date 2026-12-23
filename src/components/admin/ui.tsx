import Link from "next/link";
import type { ReactNode } from "react";

/** Title row at the top of every admin page, with an optional back link and actions. */
export function PageHeader({
  title,
  description,
  back,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  back?: { href: string; label: string };
  actions?: ReactNode;
}) {
  return (
    <header className="mb-8">
      {back && (
        <Link href={back.href} className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
          <span aria-hidden>←</span> {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl leading-tight sm:text-4xl">{title}</h1>
          {description && <div className="mt-1.5 text-sm text-muted">{description}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}

/** A titled white panel: the building block of every admin screen. */
export function Panel({
  title,
  description,
  action,
  flush = false,
  tone = "default",
  className = "",
  children,
}: {
  title?: ReactNode;
  description?: ReactNode;
  /** Shown at the right of the title row, e.g. a "View all" link. */
  action?: ReactNode;
  /** Drop the body padding, for lists that run edge to edge. */
  flush?: boolean;
  tone?: "default" | "danger";
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`overflow-hidden rounded-card border bg-white ${tone === "danger" ? "border-coral-dark/25" : "border-line"} ${className}`}>
      {title && (
        <div className={`flex flex-wrap items-start justify-between gap-3 px-5 pt-4 ${flush ? "border-b border-line pb-4" : ""}`}>
          <div>
            <h2 className={`font-sans text-[0.9375rem] font-semibold tracking-normal ${tone === "danger" ? "text-coral-deep" : ""}`}>{title}</h2>
            {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={flush ? "" : "p-5"}>{children}</div>
    </section>
  );
}

/** One headline number on the dashboard. */
export function Stat({
  label,
  value,
  hint,
  change,
  href,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  /** Percentage change against `hint`'s period; up is good. */
  change?: number | null;
  href?: string;
}) {
  const body = (
    <>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 text-3xl font-semibold">{value}</p>
      {(hint || change != null) && (
        <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-muted">
          {change != null && (
            <span className={`font-semibold ${change > 0 ? "text-emerald-700" : change < 0 ? "text-coral-dark" : ""}`}>
              <span aria-hidden>{change > 0 ? "▲" : change < 0 ? "▼" : "•"}</span>
              <span className="sr-only">{change > 0 ? "Up" : change < 0 ? "Down" : "No change,"}</span> {Math.abs(change)}%
            </span>
          )}
          {hint}
        </p>
      )}
    </>
  );
  const className = "block rounded-card border border-line bg-white p-5";
  return href ? (
    <Link href={href} className={`${className} transition hover:border-ink/30`}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

export interface FilterItem {
  href: string;
  label: string;
  active: boolean;
  count?: number;
}

const TAB_ACTIVE = { pills: "bg-ink text-paper", segmented: "bg-white text-ink shadow-sm" } as const;
const TAB_IDLE = { pills: "text-muted hover:bg-sand hover:text-ink", segmented: "text-muted hover:text-ink" } as const;

/** Links for switching a list's filter: loose pills, or a segmented control for a two-way switch. */
export function FilterTabs({ label, items, variant = "pills" }: { label: string; items: FilterItem[]; variant?: "pills" | "segmented" }) {
  const segmented = variant === "segmented";
  return (
    <nav aria-label={label} className={segmented ? "inline-flex rounded-full bg-sand p-1" : "flex flex-wrap gap-1.5"}>
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${item.active ? TAB_ACTIVE[variant] : TAB_IDLE[variant]}`}
        >
          {item.label}
          {item.count != null && (
            <span className={`rounded-full px-1.5 text-xs tabular-nums ${item.active && !segmented ? "bg-paper/15" : "bg-ink/[0.06]"}`}>{item.count}</span>
          )}
        </Link>
      ))}
    </nav>
  );
}

/** A plain GET search box; `keep` carries the other filters through the submit. */
export function SearchBox({ value, placeholder, keep = {} }: { value?: string; placeholder: string; keep?: Record<string, string | undefined> }) {
  return (
    <form role="search" className="relative w-full sm:w-72">
      {Object.entries(keep).map(([name, v]) => v && <input key={name} type="hidden" name={name} value={v} />)}
      <svg aria-hidden viewBox="0 0 20 20" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 fill-none stroke-muted stroke-[1.75]">
        <circle cx="9" cy="9" r="5.5" />
        <path d="m13 13 3.5 3.5" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        name="q"
        defaultValue={value}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-10 w-full rounded-full border border-line bg-white pr-4 pl-10 text-sm placeholder:text-muted/80 hover:border-clay focus:border-ink focus:ring-1 focus:ring-ink focus:outline-none"
      />
    </form>
  );
}

/** A client's initials in a soft circle. */
export function Avatar({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-shell font-sans font-semibold tracking-normal text-coral-deep ${size === "lg" ? "size-14 text-lg" : "size-10 text-sm"}`}
    >
      {initials}
    </span>
  );
}

/** Quiet placeholder for an empty list. */
export const EmptyState = ({ children }: { children: ReactNode }) => <p className="px-5 py-8 text-center text-sm text-muted">{children}</p>;
