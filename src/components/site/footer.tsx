import { cacheLife } from "next/cache";
import Link from "next/link";
import type { ReactNode } from "react";
import { nav } from "@/config/site";
import { weeklyHoursRows } from "@/domain/availability";
import { getBusiness } from "@/server/settings";
import { ButtonLink } from "../ui/button";
import { Container } from "../ui/primitives";
import { LEGAL_PAGES } from "./legal";
import { Logo } from "./logo";
import { socialLinks, whatsappLink } from "./social";

// Quiet links that brighten on hover: no underlines in the footer. Each keeps a 40px tap target on phones.
const link = "inline-flex min-h-10 items-center text-paper/70 transition-colors hover:text-paper focus-visible:text-paper sm:min-h-8";

/** The year for the copyright line. Cached (refreshed daily) so pages can still be prerendered. */
async function currentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export async function SiteFooter() {
  const { settings, hours } = await getBusiness();
  const social = socialLinks(settings).filter((l) => l.label !== "WhatsApp");

  return (
    <footer className="mt-auto bg-ink text-paper">
      <Container className="grid gap-x-10 gap-y-12 py-14 sm:grid-cols-2 sm:py-16 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div className="space-y-5">
          <Logo size="lg" />
          <p className="max-w-xs text-sm leading-relaxed text-paper/70">
            Braids, cornrows & locs in {settings.serviceArea}. At the studio or in your home.
          </p>
          <ButtonLink href="/book" size="sm">
            Book an appointment
          </ButtonLink>
        </div>

        <Column title="Opening hours">
          <dl className="grid max-w-56 grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            {weeklyHoursRows(hours).map((row) => (
              <div key={row.days} className="contents">
                <dt className={row.closed ? "text-paper/45" : "text-paper/70"}>{row.days}</dt>
                <dd className={`text-right tabular-nums ${row.closed ? "text-paper/45" : "font-medium"}`}>{row.text}</dd>
              </div>
            ))}
          </dl>
        </Column>

        <Column title="Get in touch">
          <ul className="text-sm">
            {settings.whatsappNumber && (
              <li>
                <a href={whatsappLink(settings.whatsappNumber)} target="_blank" rel="noopener noreferrer" className={link}>
                  WhatsApp
                </a>
              </li>
            )}
            <li>
              <a href={`mailto:${settings.contactEmail}`} className={`${link} break-all`}>
                {settings.contactEmail}
              </a>
            </li>
            {social.map((l) => (
              <li key={l.label}>
                <a href={l.href} target="_blank" rel="noopener noreferrer" className={`${link} group gap-1.5`}>
                  {l.label}
                  <span aria-hidden className="text-xs text-paper/40 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-paper/70">
                    ↗
                  </span>
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </Column>

        <Column title="Explore">
          <ul className="text-sm">
            {nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={link}>
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/account" className={link}>
                My bookings
              </Link>
            </li>
          </ul>
        </Column>
      </Container>

      <div className="border-t border-paper/10">
        <Container className="flex flex-col-reverse gap-3 py-6 text-xs text-paper/50 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {await currentYear()} {settings.businessName}. All rights reserved.
          </p>
          <nav aria-label="Legal">
            <ul className="flex flex-wrap gap-x-6">
              {LEGAL_PAGES.map((p) => (
                <li key={p.href}>
                  <Link href={p.href} className="inline-flex min-h-10 items-center transition-colors hover:text-paper sm:min-h-0">
                    {p.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </Container>
      </div>
    </footer>
  );
}

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="mb-4 font-sans text-eyebrow tracking-[0.14em] text-paper/50">{title}</h2>
      {children}
    </div>
  );
}
