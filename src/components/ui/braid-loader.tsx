"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { Container } from "./primitives";

// Three strands weaving into a plait, the brand's loading motion (it echoes the plaited F of the logo).
// Each strand is a sine wave a third of a turn apart from the next; the group slides one wavelength
// and repeats, so the plait seems to braid itself endlessly. Paths are computed once, at module load.

const WAVELENGTH = 48;
const WIDTH = 96;
const MID = 20;
const AMPLITUDE = 9;

function strand(phase: number) {
  const points: string[] = [];
  for (let x = -4; x <= WIDTH + WAVELENGTH + 4; x += 2) {
    const y = MID + AMPLITUDE * Math.sin((2 * Math.PI * x) / WAVELENGTH + phase);
    points.push(`${x},${y.toFixed(2)}`);
  }
  return `M${points.join("L")}`;
}

const STRANDS = [
  { d: strand(0), className: "stroke-coral-dark" },
  { d: strand((2 * Math.PI) / 3), className: "stroke-clay" },
  { d: strand((4 * Math.PI) / 3), className: "stroke-ink" },
];

const SIZES = { sm: "h-5 w-12", md: "h-8 w-20", lg: "h-12 w-32" } as const;

/** The animated plait on its own. Decorative: pair it with visible text or a `label`. */
export function BraidLoader({ size = "md", label, className = "" }: { size?: keyof typeof SIZES; label?: string; className?: string }) {
  const id = `braid${useId().replace(/[^\w-]/g, "")}`; // unique mask ids, so several loaders can share a page
  return (
    <span role={label ? "status" : undefined} className={`inline-flex ${className}`}>
      <svg viewBox={`0 0 ${WIDTH} 40`} aria-hidden className={`${SIZES[size]} overflow-visible`}>
        <defs>
          {/* Soft ends, so strands drift in and out instead of being cut off. */}
          <linearGradient id={`${id}-fade`}>
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.2" stopColor="#fff" />
            <stop offset="0.8" stopColor="#fff" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id={`${id}-mask`}>
            <rect width={WIDTH} height="40" fill={`url(#${id}-fade)`} />
          </mask>
        </defs>
        <g mask={`url(#${id}-mask)`}>
          <g className="animate-braid motion-reduce:animate-none" fill="none" strokeWidth="4.5" strokeLinecap="round">
            {STRANDS.map((s) => (
              <path key={s.className} d={s.d} className={s.className} />
            ))}
          </g>
        </g>
      </svg>
      {label && <span className="sr-only">{label}</span>}
    </span>
  );
}

/** A loader with a line of text, centred in its space: for a page or a section that's still loading. */
export function LoadingState({ title, detail, className = "" }: { title: string; detail?: ReactNode; className?: string }) {
  return (
    <div role="status" aria-live="polite" className={`flex flex-col items-center justify-center gap-4 py-16 text-center ${className}`}>
      <BraidLoader size="lg" />
      <div>
        <p className="font-display text-2xl">{title}</p>
        {detail && <p className="mt-1 text-sm text-muted">{detail}</p>}
      </div>
    </div>
  );
}

/**
 * Covers the page while something important happens that the client mustn't interrupt, such as
 * securing their time and opening payment. If it takes a while, the message says so.
 */
export function LoadingOverlay({ title, detail, slowDetail = "Still working on it. Please keep this page open." }: { title: string; detail?: string; slowDetail?: string }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 6000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-paper/85 backdrop-blur-sm motion-safe:animate-fade-in">
      <Container width="narrow">
        <LoadingState title={title} detail={slow ? slowDetail : detail} />
      </Container>
    </div>
  );
}
