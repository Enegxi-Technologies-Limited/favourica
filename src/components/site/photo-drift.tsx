"use client";

import Image from "next/image";
import { useState } from "react";

// Enough tiles that one copy of the strip is wider than any screen, so the loop never shows a gap.
const MIN_TILES = 8;
// Seconds each tile takes to pass; the whole loop scales with the number of tiles.
const SECONDS_PER_TILE = 9;

/**
 * Photos drifting slowly sideways in an endless strip, filling the parent as a decorative backdrop.
 * The strip is drawn twice and moved by half its width, so the end joins the start seamlessly.
 * Visitors can pause it, and it stays still for anyone who prefers reduced motion.
 */
export function PhotoDrift({ photos, className = "" }: { photos: string[]; className?: string }) {
  const [paused, setPaused] = useState(false);
  if (photos.length === 0) return null;

  const strip = Array.from({ length: Math.ceil(MIN_TILES / photos.length) }, () => photos).flat();

  return (
    <div className={`overflow-hidden ${className}`}>
      <div
        aria-hidden
        className={`flex h-full w-max animate-drift motion-reduce:animate-none ${paused ? "[animation-play-state:paused]" : ""}`}
        style={{ animationDuration: `${strip.length * SECONDS_PER_TILE}s` }}
      >
        {[...strip, ...strip].map((src, i) => (
          <div key={i} className="relative aspect-[4/5] h-full shrink-0 pr-2">
            <div className="relative size-full overflow-hidden">
              <Image src={src} alt="" fill sizes="(min-width: 1024px) 42rem, 85vw" priority={i < 2} loading={i < 2 ? undefined : "eager"} className="object-cover" />
            </div>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setPaused(!paused)}
        aria-label={paused ? "Play the photo strip" : "Pause the photo strip"}
        className="absolute right-4 bottom-4 z-10 grid size-11 place-items-center rounded-full border border-paper/30 text-paper/80 transition hover:border-paper hover:text-paper motion-reduce:hidden sm:right-6 sm:bottom-6"
      >
        <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 fill-current">
          {paused ? <path d="M4 2.5v11l9.5-5.5z" /> : <path d="M4 2.5h2.75v11H4zm5.25 0H12v11H9.25z" />}
        </svg>
      </button>
    </div>
  );
}
