"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { logout } from "@/app/admin/login/actions";
import { attempt } from "../attempt";
import { LogoMark } from "../site/logo";

// Icon paths drawn on a 24px grid with a 1.6 stroke.
const NAV = [
  { href: "/admin", label: "Dashboard", icon: "M4 5h16v15H4zM4 10h16M9 3v4m6-4v4" },
  { href: "/admin/bookings", label: "Bookings", icon: "M5 4h14v16H5zM9 9h6m-6 4h6m-6 4h3" },
  { href: "/admin/services", label: "Services & prices", icon: "M4 12 12 4h8v8l-8 8zM16 8h.01" },
  { href: "/admin/reviews", label: "Reviews", icon: "m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" },
  { href: "/admin/schedule", label: "Hours", icon: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2" },
  { href: "/admin/settings", label: "Settings", icon: "M4 7h10m4 0h2M4 17h4m4 0h8M14 5v4m-6 6v4" },
] as const;

const isActive = (pathname: string, href: string) => (href === "/admin" ? pathname === href : pathname.startsWith(href));

function Icon({ d }: { d: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

/** The links, with the current section highlighted when `pathname` is known. */
function NavLinks({ pathname, onNavigate }: { pathname: string | null; onNavigate?: () => void }) {
  return NAV.map((item) => {
    const active = pathname !== null && isActive(pathname, item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
          active ? "bg-shell text-coral-deep" : "text-muted hover:bg-sand hover:text-ink"
        }`}
      >
        <Icon d={item.icon} />
        {item.label}
      </Link>
    );
  });
}

// Reading the URL is kept to this leaf, inside Suspense, so the rest of the shell prerenders.
function ActiveNavLinks({ onNavigate }: { onNavigate?: () => void }) {
  return <NavLinks pathname={usePathname()} onNavigate={onNavigate} />;
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col px-4 py-6">
      <Link href="/admin" onClick={onNavigate} className="flex items-center gap-3 px-3">
        <LogoMark className="size-10" />
        <span>
          <span className="block font-logo text-[1.6rem] font-medium leading-none">Favourica</span>
          <span className="mt-1 block text-xs text-muted">Studio admin</span>
        </span>
      </Link>

      <nav aria-label="Admin" className="mt-8 flex-1 space-y-1">
        <Suspense fallback={<NavLinks pathname={null} onNavigate={onNavigate} />}>
          <ActiveNavLinks onNavigate={onNavigate} />
        </Suspense>
      </nav>

      <div className="space-y-1 border-t border-line pt-4 text-sm font-medium">
        <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-muted hover:bg-sand hover:text-ink">
          <Icon d="M14 4h6v6m0-6-9 9M18 14v6H4V6h6" />
          View website
        </a>
        <form action={() => attempt(logout)}>
          <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-muted hover:bg-sand hover:text-ink">
            <Icon d="M15 4h4v16h-4M10 8l-4 4 4 4m-4-4h11" />
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}

/** Sidebar on desktop; a top bar with a slide-out menu on phones. */
export function AdminShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const close = () => setMenuOpen(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <div className="min-h-dvh bg-paper lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh border-r border-line bg-white lg:block">
        <Sidebar />
      </aside>

      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-white px-4 py-2.5 lg:hidden">
        <Link href="/admin" className="flex items-center gap-2 font-logo text-2xl font-medium">
          <LogoMark className="size-8" />
          Favourica
        </Link>
        <button
          type="button"
          aria-label="Open menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(true)}
          className="flex size-11 items-center justify-center rounded-full hover:bg-sand"
        >
          <Icon d="M4 7h16M4 12h16M4 17h16" />
        </button>
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Close menu" onClick={close} className="absolute inset-0 bg-ink/40" />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-white shadow-xl">
            <Sidebar onNavigate={close} />
          </div>
        </div>
      )}

      <main className="min-w-0 px-4 py-6 sm:px-8 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
