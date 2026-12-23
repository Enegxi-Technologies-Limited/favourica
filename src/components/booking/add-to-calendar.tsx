"use client";

import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

export interface CalendarLinks {
  google: string;
  outlook: string;
  office: string;
  ics: string;
}

type Platform = "apple" | "android" | "other";

const subscribe = () => () => {};
function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac; a touch screen tells them apart (both want Apple Calendar anyway).
  if (/iPhone|iPad|iPod|Macintosh/.test(ua)) return "apple";
  if (/Android/.test(ua)) return "android";
  return "other";
}

/**
 * "Add to calendar" as a menu of calendars. Google and Outlook open their own "new event" page with
 * everything filled in, so it's one tap to save; Apple Calendar opens the .ics straight in Calendar.
 * The calendar this device most likely uses comes first.
 */
export function AddToCalendar({ links, className = "" }: { links: CalendarLinks; className?: string }) {
  const [open, setOpen] = useState(false);
  const platform = useSyncExternalStore(subscribe, detectPlatform, () => "other" as Platform);
  const root = useRef<HTMLDivElement>(null);
  const menuId = useId();

  // Kept alive in the background by Next's <Activity> when the page is left: close it on the way out.
  useLayoutEffect(() => () => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      root.current?.querySelector<HTMLButtonElement>("button")?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const google = { key: "google", label: "Google Calendar", hint: "Opens Google Calendar, ready to save", href: links.google, external: true };
  const apple = { key: "apple", label: "Apple Calendar", hint: "iPhone, iPad, Mac and most other apps", href: links.ics, external: false };
  const outlook = { key: "outlook", label: "Outlook", hint: "Outlook.com and Hotmail", href: links.outlook, external: true };
  const office = { key: "office", label: "Outlook for work", hint: "Microsoft 365 work or school account", href: links.office, external: true };
  const options = platform === "apple" ? [apple, google, outlook, office] : [google, apple, outlook, office];

  return (
    <div ref={root} className={`relative ${className}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-control border border-ink/25 px-6 text-[0.9375rem] font-semibold whitespace-nowrap text-ink transition hover:border-ink hover:bg-white active:translate-y-px"
      >
        <CalendarIcon />
        Add to calendar
        <svg aria-hidden viewBox="0 0 12 12" className={`size-3 transition-transform ${open ? "rotate-180" : ""}`}>
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      <AnimatePresence>
        {open && (
          <m.div
            id={menuId}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] } }}
            exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.12 } }}
            className="absolute top-full left-0 z-30 mt-2 origin-top-left w-72 max-w-[calc(100vw-2.5rem)] overflow-hidden rounded-2xl border border-ink/10 bg-white p-1.5 text-left shadow-[0_12px_40px_-12px_rgb(0_0_0/0.25)]"
          >
            <p className="px-3 pt-2 pb-1 text-xs font-semibold tracking-wide text-muted uppercase">Choose your calendar</p>
            <ul>
              {options.map((o) => (
                <li key={o.key}>
                  <a
                    href={o.href}
                    {...(o.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    onClick={() => setOpen(false)}
                    className="flex min-h-12 flex-col justify-center rounded-xl px-3 py-2 transition-colors hover:bg-paper focus-visible:bg-paper"
                  >
                    <span className="font-semibold">{o.label}</span>
                    <span className="text-xs text-muted">{o.hint}</span>
                  </a>
                </li>
              ))}
            </ul>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function CalendarIcon() {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="size-4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <rect x="3" y="4.5" width="14" height="12.5" rx="2.5" />
      <path d="M3 8.5h14M7 2.75v3.5M13 2.75v3.5" />
    </svg>
  );
}
