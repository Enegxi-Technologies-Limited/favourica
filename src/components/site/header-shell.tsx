"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore, type ReactNode } from "react";

/** Pages that open with a full-bleed dark hero. The page's first section must start under the header (`-mt-16`). */
const OVERLAY_ROUTES = new Set(["/"]);

/** Pages with their own bottom "Book now" bar on phones (see BookBar); the header's button steps aside there. */
const BOOK_BAR_ROUTES = new Set(["/", "/services", "/home-service"]);

const SCROLL_THRESHOLD = 24;

const subscribe = (onChange: () => void) => {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
};
const scrolledPast = () => window.scrollY > SCROLL_THRESHOLD;

// Transparent with light text while floating over the hero; solid again once the phone menu opens.
const overlay =
  "data-overlay:not-has-[[aria-expanded=true]]:border-transparent data-overlay:not-has-[[aria-expanded=true]]:bg-transparent data-overlay:not-has-[[aria-expanded=true]]:text-paper";

/** The sticky header bar: solid paper, or see-through over a hero until the visitor scrolls. */
export function HeaderShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const scrolled = useSyncExternalStore(subscribe, scrolledPast, () => false);
  const floating = OVERLAY_ROUTES.has(pathname) && !scrolled;

  return (
    <header
      data-overlay={floating || undefined}
      data-book-bar={BOOK_BAR_ROUTES.has(pathname) || undefined}
      className={`sticky top-0 z-30 border-b border-line bg-paper transition-colors duration-300 ${overlay}`}
    >
      {children}
    </header>
  );
}
