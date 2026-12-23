import type { ComponentProps, ReactNode } from "react";

export function Card({ className = "", ...props }: ComponentProps<"div">) {
  return <div className={`rounded-card border border-line bg-white p-5 ${className}`} {...props} />;
}

const widths = { page: "max-w-6xl", narrow: "max-w-3xl", text: "max-w-2xl" } as const;

export function Container({ width = "page", className = "", ...props }: { width?: keyof typeof widths } & ComponentProps<"div">) {
  return <div className={`mx-auto w-full px-5 sm:px-8 ${widths[width]} ${className}`} {...props} />;
}

/** Eyebrow label, serif heading and optional intro: the opening of every page and section. */
export function Heading({
  as: Tag = "h2",
  eyebrow,
  title,
  intro,
  inverse = false,
  className = "",
}: {
  as?: "h1" | "h2";
  /** Set on dark backgrounds. */
  inverse?: boolean;
  eyebrow?: string;
  title: ReactNode;
  intro?: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      {eyebrow && <p className={`mb-3 text-eyebrow ${inverse ? "text-clay" : "text-rose"}`}>{eyebrow}</p>}
      <Tag className={Tag === "h1" ? "text-[2.5rem] leading-[1.05] sm:text-6xl" : "text-3xl leading-tight sm:text-[2.5rem]"}>{title}</Tag>
      {intro && <div className={`mt-4 max-w-xl leading-relaxed ${inverse ? "text-paper/75" : "text-muted"}`}>{intro}</div>}
    </div>
  );
}

export function PageHeader({ eyebrow, title, intro }: { eyebrow?: string; title: string; intro?: ReactNode }) {
  return (
    <header className="border-b border-line">
      <Container className="pt-12 pb-10 sm:pt-20 sm:pb-14">
        <Heading as="h1" eyebrow={eyebrow} title={title} intro={intro} />
      </Container>
    </header>
  );
}

export function Badge({ tone = "rose", children }: { tone?: "rose" | "green" | "amber" | "grey"; children: ReactNode }) {
  const tones = {
    rose: "bg-shell text-rose",
    green: "bg-emerald-50 text-emerald-800",
    amber: "bg-amber-50 text-amber-800",
    grey: "bg-sand text-muted",
  };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-sans text-xs font-semibold tracking-normal ${tones[tone]}`}>{children}</span>;
}

/** A money amount, with aligned figures so columns of prices line up. */
export function Amount({ className = "", ...props }: ComponentProps<"span">) {
  return <span className={`font-medium tabular-nums ${className}`} {...props} />;
}

const isMoney = (value: string) => /^[+-]?£/.test(value);

export function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="divide-y divide-line text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 py-3">
          <dt className="text-muted">{label}</dt>
          <dd className="text-right font-semibold">{typeof value === "string" && isMoney(value) ? <Amount className="text-base font-normal">{value}</Amount> : value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "error" | "success"; children: ReactNode }) {
  const tones = {
    info: "border-clay/40 bg-sand text-ink",
    error: "border-coral-dark/30 bg-coral/10 text-coral-deep",
    success: "border-emerald-700/20 bg-emerald-50 text-emerald-900",
  };
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded-[0.625rem] border px-4 py-3 text-sm leading-relaxed ${tones[tone]}`}>
      {children}
    </p>
  );
}
