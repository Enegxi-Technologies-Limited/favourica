import type { Metadata } from "next";
import { pageMetadata } from "@/config/seo";
import Link from "next/link";
import { Reveal } from "@/components/motion";
import { BookBar } from "@/components/site/book-bar";
import { RatingLine } from "@/components/site/reviews";
import { ServicePrices } from "@/components/site/service-prices";
import { whatsappLink } from "@/components/site/social";
import { ArrowLink, ButtonLink } from "@/components/ui/button";
import { Container, Heading } from "@/components/ui/primitives";
import { typicalDuration } from "@/domain/catalogue";
import { proofByStyle } from "@/domain/reviews";
import { nextFreeDay } from "@/server/availability";
import { getCatalogue } from "@/server/catalogue";
import { getPublishedReviews } from "@/server/reviews";
import { servicePath } from "@/server/seo/structured-data";
import { getBusiness } from "@/server/settings";

export const metadata: Metadata = pageMetadata({
  title: "Braiding prices in Derby & Burton",
  description:
    "The full price list for knotless, box and Fulani braids, cornrows, locs, men's and children's styles in Derby & Burton. Every size and length, with how long each takes.",
  path: "/services",
});

export default async function ServicesPage() {
  const [catalogue, { settings }, { reviews, summary }] = await Promise.all([getCatalogue(), getBusiness(), getPublishedReviews()]);
  const nextFree = await nextFreeDay(typicalDuration(catalogue.flatMap((c) => c.services)));
  const proof = proofByStyle(reviews);
  const whatsapp = settings.whatsappNumber ? whatsappLink(settings.whatsappNumber, "Hi! I'm not sure which style to book. Can you help?") : undefined;

  return (
    <>
      <header className="border-b border-line">
        <Container className="grid gap-8 pt-12 pb-10 sm:pt-20 sm:pb-14 lg:grid-cols-[1fr_auto] lg:items-end">
          <Heading
            as="h1"
            eyebrow="Price list"
            title="Services & prices"
            intro={<p>Every price is right here. Pick a style to see your full price for the size and length you want. Prices don&apos;t include braiding hair.</p>}
          />
          <div className="flex flex-col items-start gap-3 lg:items-end">
            <ButtonLink href="/book" size="lg">
              Book an appointment
            </ButtonLink>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted">
              {summary && (
                <Link href="/reviews" className="hover:text-ink">
                  <RatingLine summary={summary} />
                </Link>
              )}
              {nextFree && (
                <span className="inline-flex items-center gap-2">
                  <span aria-hidden className="size-2 rounded-full bg-emerald-500" />
                  Next free: <span className="font-semibold text-ink">{nextFree}</span>
                </span>
              )}
            </div>
          </div>
        </Container>
      </header>

      <nav aria-label="Categories" className="sticky top-16 z-20 border-b border-line bg-paper/95 backdrop-blur">
        <Container className="flex gap-2 overflow-x-auto py-3 [scrollbar-width:none]">
          {catalogue.map((c) => (
            <a
              key={c.id}
              href={`#${c.slug}`}
              className="flex h-11 shrink-0 items-center rounded-full border border-line px-4 text-sm font-medium whitespace-nowrap transition hover:border-ink"
            >
              {c.name}
            </a>
          ))}
        </Container>
      </nav>

      <Container className="divide-y divide-line">
        {catalogue.map((category) => {
          const showNames = category.services.length > 1 || category.services[0].name !== category.name;
          return (
            <section key={category.id} id={category.slug} className="grid scroll-mt-32 gap-8 py-12 sm:py-16 lg:grid-cols-[16rem_1fr] lg:gap-12">
              <Reveal>
                <h2 className="text-3xl leading-tight sm:text-4xl">{category.name}</h2>
                {category.description && <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{category.description}</p>}
              </Reveal>
              <div className="space-y-12">
                {category.services.map((service) => (
                  <Reveal key={service.id} delay={0.08}>
                    <ServicePrices service={service} showName={showNames} proof={proof[service.id]} detailsHref={servicePath(service)} />
                  </Reveal>
                ))}
              </div>
            </section>
          );
        })}
      </Container>

      <section className="bg-shell py-16 sm:py-24">
        <Container className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <Heading
            title="Not sure which style to pick?"
            intro="Send us a photo of the look you want and we'll tell you which style it is and what it costs. Or choose the closest one and add a note when you book."
          />
          <div className="flex flex-wrap items-center gap-x-7 gap-y-3">
            {whatsapp ? (
              <ButtonLink href={whatsapp} target="_blank" rel="noopener noreferrer" size="lg">
                Ask on WhatsApp
              </ButtonLink>
            ) : (
              <ButtonLink href="/contact" size="lg">
                Ask us
              </ButtonLink>
            )}
            <ArrowLink href="/book">Start booking</ArrowLink>
          </div>
        </Container>
      </section>

      <BookBar summary={summary} nextFree={nextFree} whatsapp={whatsapp} />
    </>
  );
}
