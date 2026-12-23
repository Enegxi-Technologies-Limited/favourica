"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOutAction } from "@/app/(site)/account/actions";
import { attempt } from "../attempt";

const LINKS = [
  { href: "/account", label: "Overview" },
  { href: "/account/bookings", label: "Bookings" },
  { href: "/account/profile", label: "Your details" },
];

/** Tabs across the top on phones; a sidebar list on wide screens. */
export function AccountNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Your account" className="lg:sticky lg:top-24 lg:self-start">
      <ul className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0 lg:flex-col lg:gap-1 lg:overflow-visible">
        {LINKS.map((link) => (
          <li key={link.href} className="shrink-0">
            <Link
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
              className="flex h-11 items-center rounded-control border border-line bg-white px-4 text-sm font-semibold transition hover:border-ink/40 aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-paper lg:rounded-[0.625rem] lg:border-transparent lg:bg-transparent lg:aria-[current=page]:border-transparent lg:aria-[current=page]:bg-shell lg:aria-[current=page]:text-ink"
            >
              {link.label}
            </Link>
          </li>
        ))}
        <li className="shrink-0 lg:mt-4 lg:border-t lg:border-line lg:pt-4">
          <form action={() => attempt(signOutAction)}>
            <button type="submit" className="flex h-11 items-center rounded-control px-4 text-sm font-semibold text-muted transition hover:text-ink lg:w-full lg:rounded-[0.625rem]">
              Sign out
            </button>
          </form>
        </li>
      </ul>
    </nav>
  );
}
