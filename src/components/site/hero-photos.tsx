"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

export interface HeroPhoto {
  name: string;
  slug: string;
  photoUrl: string;
  price: string | null;
}

const HOLD_MS = 5000;

/**
 * The homepage's photos, one at a time: each holds, then slides on to the next, round and round.
 * It waits while someone is pointing at it or has pressed pause, and never moves by itself for
 * visitors who ask for reduced motion (they can still use the markers). Fills its parent.
 */
export function HeroPhotos({ photos }: { photos: HeroPhoto[] }) {
  const [{ current, previous }, setShown] = useState<{ current: number; previous: number | null }>({ current: 0, previous: null });
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  // The first photo loads with the page; the others follow once it's up, so they're ready before their turn.
  const [ready, setReady] = useState(false);

  const show = (index: number) => setShown((s) => (index === s.current ? s : { current: index, previous: s.current }));

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 1000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (paused || held || photos.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setShown({ current: (current + 1) % photos.length, previous: current }), HOLD_MS);
    return () => clearTimeout(timer);
  }, [current, paused, held, photos.length]);

  const photo = photos[current];

  return (
    <div
      role="group"
      aria-label="Recent work"
      className="absolute inset-0 overflow-hidden bg-sand"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
    >
      {photos.map((p, i) => {
        if (i > 0 && !ready && i !== current) return null;
        // The one arriving and the one leaving move together; the rest wait, unseen, on the right.
        const place = i === current ? "translate-x-0" : i === previous ? "-translate-x-full" : "translate-x-full";
        const moving = i === current || i === previous;
        return (
          <div
            key={p.slug}
            aria-hidden={i !== current}
            className={`absolute inset-0 ${place} ${moving ? "transition-transform duration-[900ms] ease-[cubic-bezier(0.65,0,0.35,1)]" : "invisible"}`}
          >
            <Image
              src={p.photoUrl}
              alt={`${p.name} by Favourica`}
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              priority={i === 0}
              loading={i === 0 ? undefined : "eager"}
              className="object-cover object-[50%_22%]"
            />
          </div>
        );
      })}

      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-3 sm:p-5">
        <Link href={`/book?service=${photo.slug}`} className="flex min-h-11 items-center gap-1.5 rounded-control bg-paper px-3.5 text-sm transition-colors hover:text-coral-dark">
          <span className="font-semibold">{photo.name}</span>
          {photo.price && <span className="text-muted">from {photo.price}</span>}
        </Link>
        {photos.length > 1 && (
          <div className="flex items-center rounded-control bg-paper px-1">
            {photos.map((p, i) => (
              <button key={p.slug} type="button" onClick={() => show(i)} aria-label={`Show ${p.name}`} aria-current={i === current || undefined} className="group grid h-11 w-6 place-items-center">
                <span className="size-2 rounded-full bg-ink/25 transition group-hover:bg-ink/60 group-aria-[current]:scale-125 group-aria-[current]:bg-coral-dark" />
              </button>
            ))}
            <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play photos" : "Pause photos"} className="grid h-11 w-9 place-items-center text-muted hover:text-ink motion-reduce:hidden">
              <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 fill-current">
                <path d={paused ? "M4 2.5v11l9-5.5z" : "M4 2.5h2.75v11H4zM9.25 2.5H12v11H9.25z"} />
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
