"use client";

import { useId } from "react";
import type { ServiceOption } from "@/domain/catalogue";

const VIEW = { width: 260, height: 300 };
const CX = 80; // the figure's centre line
const ROOT_Y = 70; // where braids leave the head and start to fall
const FULL_Y = 226; // the longest a braid can grow
const BRAID_COUNT = 13;

const LEVELS = [
  { key: "shoulder", label: "Shoulder", y: 90, match: ["shoulder"] },
  { key: "mid-back", label: "Mid-back", y: 132, match: ["mid", "lemonade"] },
  { key: "waist", label: "Waist", y: 172, match: ["waist"] },
  { key: "bum", label: "Bum", y: 220, match: ["bum", "hip"] },
] as const;

type Level = (typeof LEVELS)[number];

/** Maps an owner-defined length label ("Lemonade style", "Waist length") onto a level of the figure. */
function levelOf(label: string): Level | undefined {
  const l = label.toLowerCase();
  return LEVELS.find((level) => level.match.some((word) => l.includes(word)));
}

type Braid = { d: string; lengthTo: (y: number) => number };

/** Braids fan out from the crown, drape over the shoulders, then fall straight down the back. */
const BRAIDS: Braid[] = Array.from({ length: BRAID_COUNT }, (_, i) => {
  const t = i / (BRAID_COUNT - 1) - 0.5; // -0.5 (left) … 0.5 (right)
  const start = { x: CX + t * 30, y: 16 + (t * 2) ** 2 * 22 };
  const drape = { x: CX + t * 50, y: ROOT_Y };
  const tip = { x: CX + t * 56 + ((i * 7) % 5) - 2, y: FULL_Y + ((i * 5) % 4) };
  const crownLength = Math.hypot(drape.x - start.x, drape.y - start.y) * 1.08;
  const fallLength = Math.hypot(tip.x - drape.x, tip.y - drape.y);
  return {
    d: `M${start.x} ${start.y} Q${drape.x} ${start.y + 18} ${drape.x} ${drape.y} L${tip.x} ${tip.y}`,
    lengthTo: (y) => crownLength + (Math.max(0, Math.min(y, tip.y) - ROOT_Y) / (tip.y - ROOT_Y)) * fallLength,
  };
});

const BODY = {
  torso:
    "M72 72 C64 80 48 82 42 90 C39 100 48 112 52 124 C56 145 54 160 56 172 C56 190 46 205 48 222 C49 238 54 252 58 300 L102 300 C106 252 111 238 112 222 C114 205 104 190 104 172 C106 160 104 145 108 124 C112 112 121 100 118 90 C112 82 96 80 88 72 Z",
  leftArm: "M44 88 C34 96 31 118 31 140 C31 168 29 196 27 224 C26 234 34 238 37 229 C40 204 44 176 47 150 C49 132 50 112 50 100 Z",
  rightArm: "M116 88 C126 96 129 118 129 140 C129 168 131 196 133 224 C134 234 126 238 123 229 C120 204 116 176 113 150 C111 132 110 112 110 100 Z",
  neck: "M73 50 L87 50 L89 76 L71 76 Z",
};

const COLOURS = {
  skin: "#9a6a52",
  skinShade: "#85583f",
  top: "#f6d3cf",
  bottoms: "#e3b8b4",
  hair: "#2b1c19",
  plait: "#6b4636",
};

/**
 * Interactive length guide: a figure seen from behind whose braids grow to the chosen length.
 * Each level the service offers is a button that picks that length.
 */
export function LengthGuide({
  lengths,
  selectedId,
  onSelect,
}: {
  lengths: ServiceOption[];
  selectedId?: string;
  onSelect: (option: ServiceOption) => void;
}) {
  const uid = useId().replace(/[^\w-]/g, "");
  const optionAt = new Map<Level["key"], ServiceOption>();
  for (const option of lengths) {
    const level = levelOf(option.label);
    if (level && !optionAt.has(level.key)) optionAt.set(level.key, option);
  }
  if (optionAt.size === 0) return null;

  const selected = lengths.find((o) => o.id === selectedId);
  const active = selected ? levelOf(selected.label) : undefined;
  const braidY = active?.y ?? LEVELS[0].y;
  const pct = (n: number, of: number) => `${(n / of) * 100}%`;

  return (
    <figure className="mx-auto w-full max-w-[260px]">
      <div className="relative" style={{ aspectRatio: `${VIEW.width} / ${VIEW.height}` }}>
        <svg viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} aria-hidden className="absolute inset-0 h-full w-full">
          <defs>
            <linearGradient id={`${uid}-fade`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0.78" stopColor="white" />
              <stop offset="1" stopColor="white" stopOpacity="0" />
            </linearGradient>
            <mask id={`${uid}-fade-mask`}>
              <rect width={VIEW.width} height={VIEW.height} fill={`url(#${uid}-fade)`} />
            </mask>
            <clipPath id={`${uid}-top`}>
              <rect x="0" y="96" width={VIEW.width} height="80" />
            </clipPath>
            <clipPath id={`${uid}-bottoms`}>
              <rect x="0" y="176" width={VIEW.width} height={VIEW.height} />
            </clipPath>
            {/* Reveals each braid up to the chosen length; the round cap gives each braid a soft tip. */}
            <mask id={`${uid}-grow`}>
              {BRAIDS.map((b, i) => (
                <path
                  key={i}
                  d={b.d}
                  fill="none"
                  stroke="white"
                  strokeWidth="6"
                  strokeLinecap="round"
                  style={{ strokeDasharray: `${b.lengthTo(braidY)} 999`, transition: "stroke-dasharray 600ms cubic-bezier(.3,.7,.3,1)" }}
                />
              ))}
            </mask>
          </defs>

          {/* Figure */}
          <g mask={`url(#${uid}-fade-mask)`}>
            <path d={BODY.leftArm} fill={COLOURS.skinShade} />
            <path d={BODY.rightArm} fill={COLOURS.skinShade} />
            <path d={BODY.neck} fill={COLOURS.skinShade} />
            <path d={BODY.torso} fill={COLOURS.skin} />
            <path d={BODY.torso} fill={COLOURS.top} clipPath={`url(#${uid}-top)`} />
            <path d="M66 78 L64 98 M94 78 L96 98" stroke={COLOURS.top} strokeWidth="2.5" strokeLinecap="round" />
            <path d={BODY.torso} fill={COLOURS.bottoms} clipPath={`url(#${uid}-bottoms)`} />
            <ellipse cx={CX - 20} cy="40" rx="3.5" ry="6" fill={COLOURS.skinShade} />
            <ellipse cx={CX + 20} cy="40" rx="3.5" ry="6" fill={COLOURS.skinShade} />
            <ellipse cx={CX} cy="35" rx="20.5" ry="23" fill={COLOURS.hair} />
          </g>

          {/* Length markers */}
          {LEVELS.map((level) => {
            const isActive = level.key === active?.key;
            return (
              <line
                key={level.key}
                x1="18"
                x2="156"
                y1={level.y}
                y2={level.y}
                stroke={isActive ? "var(--color-coral)" : "var(--color-muted)"}
                strokeOpacity={isActive ? 1 : 0.35}
                strokeWidth={isActive ? 1.5 : 1}
                strokeDasharray={isActive ? undefined : "3 4"}
              />
            );
          })}

          {/* Braids: a dark base with a lighter dashed overlay that reads as the plait */}
          <g mask={`url(#${uid}-grow)`} opacity={active ? 1 : 0.55} className="transition-opacity duration-500">
            {BRAIDS.map((b, i) => (
              <g key={i}>
                <path d={b.d} fill="none" stroke={COLOURS.hair} strokeWidth="4.2" strokeLinecap="round" />
                <path d={b.d} fill="none" stroke={COLOURS.plait} strokeWidth="2.2" strokeDasharray="2.4 2.2" strokeLinecap="round" />
              </g>
            ))}
          </g>
        </svg>

        {LEVELS.map((level) => {
          const option = optionAt.get(level.key);
          const isActive = level.key === active?.key;
          return (
            <button
              key={level.key}
              type="button"
              disabled={!option}
              aria-pressed={isActive}
              onClick={() => option && onSelect(option)}
              className={`absolute -translate-y-1/2 rounded-full px-3 py-1 text-sm transition ${
                isActive
                  ? "bg-coral-dark font-semibold text-white"
                  : "border border-line bg-white text-ink hover:border-coral-dark hover:text-coral-dark disabled:border-transparent disabled:bg-transparent disabled:text-muted/50"
              }`}
              style={{ top: pct(level.y, VIEW.height), left: pct(160, VIEW.width) }}
            >
              {level.label}
            </button>
          );
        })}
      </div>
      <figcaption className="mt-2 text-center text-sm text-muted" aria-live="polite">
        {selected ? (
          <>
            Showing <span className="font-semibold text-ink">{selected.label.toLowerCase()}</span>
          </>
        ) : (
          "Tap a length to see how long it falls"
        )}
      </figcaption>
    </figure>
  );
}
