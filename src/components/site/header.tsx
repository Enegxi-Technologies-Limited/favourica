import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink } from "../ui/button";
import { Container } from "../ui/primitives";
import { HeaderShell } from "./header-shell";
import { Logo } from "./logo";
import { DesktopNav, MobileMenu } from "./site-nav";

/**
 * Where clients sign in to see their bookings: words on wide screens, an icon on phones. The
 * narrowest phones have no room for it beside Book now; it's in their menu instead.
 */
const MyBookings = () => (
  <Link
    href="/account"
    className="flex size-11 items-center justify-center gap-2 rounded-full text-sm font-medium hover:bg-ink/5 max-[389px]:hidden lg:w-auto lg:px-3"
  >
    <svg aria-hidden viewBox="0 0 24 24" className="size-5.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <circle cx="12" cy="8.5" r="3.75" />
      <path d="M4.75 19.5c1.2-3.3 4-5 7.25-5s6.05 1.7 7.25 5" />
    </svg>
    <span className="max-lg:sr-only">My bookings</span>
  </Link>
);

const BookNow = ({ className = "" }: { className?: string }) => (
  <ButtonLink href="/book" size="sm" className={className}>
    Book now
  </ButtonLink>
);

/**
 * The navigation reads the URL, which isn't known while pages with dynamic params (such as a
 * client's booking link) prerender. Those briefly show this plain bar; other pages resolve up front.
 */
function StaticHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Logo />
        <BookNow />
      </Container>
    </header>
  );
}

export function SiteHeader() {
  return (
    <Suspense fallback={<StaticHeader />}>
      <HeaderShell>
        <Container className="flex h-16 items-center justify-between gap-3">
          <Logo />
          <DesktopNav />
          <div className="flex items-center sm:gap-1">
            <MyBookings />
            <BookNow className="max-sm:px-3.5 max-sm:in-data-book-bar:hidden" />
            <MobileMenu />
          </div>
        </Container>
      </HeaderShell>
    </Suspense>
  );
}
