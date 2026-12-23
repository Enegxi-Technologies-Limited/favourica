"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Pages with their own bottom "Book now" bar on phones (see BookBar); the header's button steps aside there. */
const BOOK_BAR_ROUTES = new Set(["/", "/services", "/home-service"]);

/** The sticky header bar. */
export function HeaderShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <header data-book-bar={BOOK_BAR_ROUTES.has(pathname) || undefined} className="sticky top-0 z-30 border-b border-line bg-paper">
      {children}
    </header>
  );
}
