import Link from "next/link";
import type { ComponentProps } from "react";

const variants = {
  primary: "bg-coral-dark text-white hover:bg-coral-deep",
  secondary: "border border-ink/25 text-ink hover:border-ink hover:bg-white",
  ghost: "text-ink hover:bg-ink/5",
  inverse: "bg-paper text-ink hover:bg-white",
  danger: "border border-coral-dark/40 text-coral-dark hover:bg-coral-dark/5",
} as const;

// Every size keeps at least a 44px tap target.
const sizes = { sm: "h-11 px-4 text-sm", md: "h-12 px-6 text-[0.9375rem]", lg: "h-14 px-8 text-base" } as const;

interface StyleProps {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  className?: string;
}

const classes = ({ variant = "primary", size = "md", className = "" }: StyleProps) =>
  `inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-semibold whitespace-nowrap transition active:translate-y-px disabled:pointer-events-none disabled:opacity-45 ${variants[variant]} ${sizes[size]} ${className}`;

export function Button({ variant, size, className, ...props }: StyleProps & ComponentProps<"button">) {
  return <button className={classes({ variant, size, className })} {...props} />;
}

export function ButtonLink({ variant, size, className, ...props }: StyleProps & ComponentProps<typeof Link>) {
  return <Link className={classes({ variant, size, className })} {...props} />;
}

/** A full-width list row in the display serif with a trailing arrow, for menus and link lists. */
export function RowLink({ className = "", children, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link className={`group flex min-h-16 items-center justify-between gap-4 py-4 font-display text-2xl transition-colors hover:text-coral-dark ${className}`} {...props}>
      {children}
      <span aria-hidden className="font-sans text-base text-muted transition-transform group-hover:translate-x-0.5">
        →
      </span>
    </Link>
  );
}

/** An inline text link with an arrow, for secondary navigation next to a primary button. */
export function ArrowLink({ className = "", children, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      className={`group inline-flex min-h-11 items-center gap-1.5 font-semibold underline decoration-ink/25 underline-offset-[6px] transition-colors hover:decoration-current ${className}`}
      {...props}
    >
      {children}
      <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
    </Link>
  );
}
