"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { RatingSummary } from "@/domain/reviews";
import { Stars } from "../ui/stars";

/**
 * A "Book now" bar at the bottom of phone screens, in easy thumb reach, once the visitor has
 * scrolled past the hero. It steps aside at the footer. The header hides its own button on
 * pages that use this (see BOOK_BAR_ROUTES), so there's only ever one.
 */
export function BookBar({ summary, nextFree, whatsapp }: { summary: RatingSummary | null; nextFree: string | null; whatsapp?: string }) {
  const [pastHero, setPastHero] = useState(false);
  const [atFooter, setAtFooter] = useState(false);

  useEffect(() => {
    const update = () => setPastHero(window.scrollY > window.innerHeight * 0.6);
    update();
    window.addEventListener("scroll", update, { passive: true });
    const footer = document.querySelector("footer");
    const observer = new IntersectionObserver(([entry]) => setAtFooter(entry.isIntersecting));
    if (footer) observer.observe(footer);
    return () => {
      window.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);

  const shown = pastHero && !atFooter;

  return (
    <div
      inert={!shown}
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgb(0_0_0/0.06)] backdrop-blur transition-transform duration-300 motion-reduce:transition-none sm:hidden ${shown ? "translate-y-0" : "translate-y-full"}`}
    >
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1 text-xs leading-snug text-muted">
          {summary ? (
            <span className="flex items-center gap-1.5">
              <Stars rating={summary.average} className="size-3.5" />
              <span className="font-semibold text-ink">{summary.average.toFixed(1)}</span>
            </span>
          ) : (
            <span className="block font-semibold text-ink">Full price before you pay</span>
          )}
          <span className="block">{nextFree ? `Next free: ${nextFree}` : "Book in a couple of minutes"}</span>
        </div>
        {whatsapp && (
          <a
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Ask a question on WhatsApp"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-control border border-ink/20 text-ink"
          >
            <svg aria-hidden viewBox="0 0 20 20" className="size-5 fill-none stroke-current stroke-[1.5]">
              <path d="M4 4.5h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H8l-3.5 3v-3H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1Z" strokeLinejoin="round" />
            </svg>
          </a>
        )}
        <Link href="/book" className="inline-flex h-11 shrink-0 items-center rounded-control bg-coral-dark px-6 text-sm font-semibold text-white active:translate-y-px">
          Book now
        </Link>
      </div>
    </div>
  );
}
