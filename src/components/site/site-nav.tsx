"use client";

import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { nav } from "@/config/site";
import { EASE } from "../motion";
import { RowLink } from "../ui/button";

const current = (href: string, pathname: string) => (href === pathname ? "page" : undefined);

export function DesktopNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="hidden gap-8 text-sm font-medium md:flex">
      {nav.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={current(item.href, pathname)}
          className="py-2 underline decoration-transparent underline-offset-[6px] transition hover:decoration-ink/40 aria-[current=page]:decoration-coral-dark"
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

const menuItem = { hidden: { opacity: 0, x: -10 }, shown: { opacity: 1, x: 0, transition: { duration: 0.35, ease: EASE } } };

/** Phone navigation: a menu button that opens a full-width panel under the header. */
export function MobileMenu() {
  const pathname = usePathname();
  // Remembering where the menu was opened closes it automatically once the visitor navigates.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpenOn(null);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  return (
    <div className="-mr-2 md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpenOn(open ? null : pathname)}
        className="flex size-11 items-center justify-center rounded-full hover:bg-ink/5"
      >
        <span className="sr-only">{open ? "Close menu" : "Menu"}</span>
        <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path d={open ? "M6 6l12 12M18 6L6 18" : "M4 8h16M4 16h16"} />
        </svg>
      </button>
      <AnimatePresence>
        {open && (
          <m.nav
            id="mobile-menu"
            aria-label="Main"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.3, ease: EASE } }}
            exit={{ opacity: 0, y: -6, transition: { duration: 0.15 } }}
            className="absolute inset-x-0 top-full h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line bg-paper"
          >
            <m.ul className="divide-y divide-line px-5" initial="hidden" animate="shown" variants={{ shown: { transition: { staggerChildren: 0.04, delayChildren: 0.05 } } }}>
              {nav.map((item) => (
                <m.li key={item.href} variants={menuItem}>
                  <RowLink href={item.href} aria-current={current(item.href, pathname)} onClick={() => setOpenOn(null)} className="aria-[current=page]:text-coral-dark">
                    {item.label}
                  </RowLink>
                </m.li>
              ))}
              <m.li variants={menuItem}>
                <RowLink href="/account" aria-current={current("/account", pathname)} onClick={() => setOpenOn(null)} className="aria-[current=page]:text-coral-dark">
                  My bookings
                </RowLink>
              </m.li>
            </m.ul>
          </m.nav>
        )}
      </AnimatePresence>
    </div>
  );
}
