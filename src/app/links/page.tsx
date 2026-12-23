import type { Metadata } from "next";
import Link from "next/link";
import { LogoMark } from "@/components/site/logo";
import { ServiceImage } from "@/components/site/service-image";
import { socialLinks } from "@/components/site/social";
import { ButtonLink, RowLink } from "@/components/ui/button";
import { describeWeeklyHours } from "@/domain/availability";
import { getCatalogue } from "@/server/catalogue";
import { getBusiness } from "@/server/settings";

// A link-in-bio hub that repeats the main site's links: kept out of search results so it doesn't compete.
export const metadata: Metadata = { title: "Links", robots: { index: false, follow: true } };

const PREVIEW_COUNT = 3;

/** Link-in-bio page for Instagram/TikTok. Each booking link carries ?ref=bio so bookings can be attributed. */
export default async function LinksPage() {
  const [catalogue, { settings, hours }] = await Promise.all([getCatalogue(), getBusiness()]);
  const photographed = catalogue.flatMap((c) => c.services).filter((s) => s.photoUrl && s.pricingType !== "custom").slice(0, PREVIEW_COUNT);
  const openHours = describeWeeklyHours(hours).find((line) => !line.endsWith("Closed"));
  const links = [
    { href: "/services", label: "Styles & prices" },
    { href: "/home-service", label: "Home service" },
    { href: "/policies", label: "Policies & FAQ" },
  ];

  return (
    <main className="flex min-h-dvh justify-center px-5 py-14">
      <div className="w-full max-w-sm">
        <header className="text-center">
          <LogoMark className="mx-auto mb-5 size-20" />
          <h1 className="text-6xl">Favourica</h1>
          <p className="mt-3 text-eyebrow text-muted">Hair & Beauty · {settings.serviceArea}</p>
          {openHours && <p className="mt-4 text-sm text-muted">Open {openHours}</p>}
        </header>

        {photographed.length > 0 && (
          <ul className="mt-8 grid grid-cols-3 gap-2">
            {photographed.map((service) => (
              <li key={service.id}>
                <Link href={`/book?service=${service.slug}&ref=bio`} className="group relative block aspect-[4/5] overflow-hidden rounded-card">
                  <ServiceImage name={`Book ${service.name}`} photoUrl={service.photoUrl} sizes="8rem" priority />
                </Link>
              </li>
            ))}
          </ul>
        )}

        <ButtonLink href="/book?ref=bio" size="lg" className="mt-6 w-full">
          Book now
        </ButtonLink>
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {links.map((l) => (
            <li key={l.href}>
              <RowLink href={l.href}>{l.label}</RowLink>
            </li>
          ))}
        </ul>
        <ul className="mt-6 flex flex-wrap justify-center gap-x-6 text-sm font-medium">
          {socialLinks(settings).map((l) => (
            <li key={l.label}>
              <a href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center underline decoration-ink/25 underline-offset-4 hover:decoration-ink">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
