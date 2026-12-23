import type { Metadata } from "next";
import { pageMetadata } from "@/config/seo";
import type { ReactNode } from "react";
import { BookBar } from "@/components/site/book-bar";
import { Faq } from "@/components/site/faq";
import { HomeServiceCheck } from "@/components/site/home-service-check";
import { RatingLine } from "@/components/site/reviews";
import { whatsappLink } from "@/components/site/social";
import { ButtonLink } from "@/components/ui/button";
import { Amount, Container, Heading } from "@/components/ui/primitives";
import { typicalDuration } from "@/domain/catalogue";
import { formatPence } from "@/domain/money";
import { nextFreeDay } from "@/server/availability";
import { getCatalogue } from "@/server/catalogue";
import { getPublishedReviews } from "@/server/reviews";
import { getBusiness } from "@/server/settings";

export const metadata: Metadata = pageMetadata({
  title: "Mobile braider in Derby & Burton: braids at home",
  description: "A mobile hair braider who comes to you across Derby, Burton upon Trent and nearby villages. Check your postcode for the exact travel fee and book online.",
  path: "/home-service",
});

const REASONS = [
  ["Your own space", "No travel, no waiting around. Put on a film, get comfy and let us do the work."],
  ["Made for long styles", "Knotless and boho sessions can run for hours. They feel a lot shorter on your own sofa."],
  ["Easy with little ones", "Kids' styles at home mean no car seats, no waiting rooms and no bored children."],
] as const;

const READY = [
  "A chair with a back, near a power socket",
  "Good light, ideally by a window",
  "Hair washed, detangled and blow-dried",
  "Your braiding hair, if your style needs it. We'll tell you how many packs when you book",
];

export default async function HomeServicePage() {
  const [{ settings, zones, policies }, catalogue, { summary }] = await Promise.all([getBusiness(), getCatalogue(), getPublishedReviews()]);
  const nextFree = await nextFreeDay(typicalDuration(catalogue.flatMap((c) => c.services)));
  const comfort = zones.filter((z) => z.model === "comfort");
  const mileage = zones.find((z) => z.model === "mileage");
  const homePolicy = policies.find((p) => p.slug === "home-service");
  const cheapestFee = comfort.length ? Math.min(...comfort.map((z) => z.fixedFeePence)) : null;
  const whatsapp = settings.whatsappNumber ? whatsappLink(settings.whatsappNumber, "Hi! I have a question about home appointments.") : undefined;

  const faqs: [string, ReactNode][] = [
    ["Which areas do you cover?", `Anywhere within ${settings.maxRadiusMiles} miles of ${settings.serviceArea}. Pop your postcode in above and you'll know straight away.`],
    ["When do I pay the travel fee?", "On the day, along with the rest of your appointment. It's included in your price before you book, so there are no surprises."],
    ...(settings.homeMinSpendPence > 0
      ? ([["Is there a minimum spend?", `Yes, home appointments start from ${formatPence(settings.homeMinSpendPence)} for the style itself, not counting travel.`]] as [string, ReactNode][])
      : []),
    ["I'm outside your area. Can you still come?", "Check your postcode anyway. If you're just outside, you can send us a request and we'll let you know."],
    ...(homePolicy ? ([["Anything else I should know?", homePolicy.body]] as [string, ReactNode][]) : []),
  ];

  return (
    <>
      <header className="border-b border-line bg-shell/50">
        <Container className="grid gap-10 pt-12 pb-12 sm:pt-20 sm:pb-16 lg:grid-cols-[1fr_26rem] lg:items-center lg:gap-16">
          <div>
            <Heading
              as="h1"
              eyebrow="We come to you"
              title="Fresh braids, without leaving the house."
              intro={<p>We come to you, anywhere around {settings.serviceArea}. Check your postcode and you&apos;ll see the exact travel fee before you book.</p>}
            />
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
              {summary && <RatingLine summary={summary} />}
              {nextFree && (
                <span className="inline-flex items-center gap-2">
                  <span aria-hidden className="size-2 rounded-full bg-emerald-500" />
                  Next free: <span className="font-semibold text-ink">{nextFree}</span>
                </span>
              )}
              {cheapestFee != null && (
                <span>
                  Travel from <Amount className="text-ink">{formatPence(cheapestFee)}</Amount>
                </span>
              )}
            </div>
          </div>

          <div id="check" className="scroll-mt-24 rounded-card border border-line bg-white p-6 shadow-[0_12px_40px_rgb(0_0_0/0.06)] sm:p-7">
            <h2 className="font-sans text-lg font-semibold tracking-normal">Do we cover you?</h2>
            <p className="mt-1 mb-5 text-sm text-muted">It takes a few seconds.</p>
            <HomeServiceCheck />
          </div>
        </Container>
      </header>

      <section className="py-16 sm:py-20">
        <Container>
          <ul className="grid gap-8 sm:grid-cols-3 sm:gap-6">
            {REASONS.map(([title, text]) => (
              <li key={title} className="border-t border-ink/20 pt-5">
                <h3 className="font-display text-2xl">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="border-y border-line bg-white py-16 sm:py-20">
        <Container className="grid gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <Heading eyebrow="Travel" title="One clear fee, shown upfront" intro="Nearby areas pay a flat fee. Further out, it's worked out by distance." />
            <div className="mt-8 space-y-6">
              {comfort.length > 0 && (
                <ul className="divide-y divide-line border-y border-line">
                  {comfort.map((z) => (
                    <li key={z.name} className="flex items-baseline justify-between gap-4 py-3.5">
                      <span>
                        <span className="font-semibold">{z.name}</span>
                        <span className="block text-xs text-muted">{z.postcodePrefixes.join(", ")}</span>
                      </span>
                      <Amount className="text-lg">{formatPence(z.fixedFeePence)}</Amount>
                    </li>
                  ))}
                </ul>
              )}
              {mileage && (
                <p className="rounded-card bg-sand/60 px-5 py-4 text-sm leading-relaxed">
                  <span className="font-semibold">Villages and outer areas:</span> <Amount>{formatPence(mileage.callOutPence)}</Amount> call-out plus{" "}
                  <Amount>{formatPence(mileage.perMilePence)}</Amount> a mile, there and back.
                </p>
              )}
            </div>
          </div>

          <div>
            <Heading eyebrow="Before we arrive" title="What to have ready" />
            <ul className="mt-8 space-y-4">
              {READY.map((item) => (
                <li key={item} className="flex gap-3 leading-relaxed">
                  <svg aria-hidden viewBox="0 0 20 20" className="mt-1 size-5 shrink-0 fill-none stroke-coral-dark stroke-2">
                    <path d="m5 10.5 3 3 7-7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container className="grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <Heading eyebrow="Questions" title="Home appointments, answered" />
          <Faq items={faqs} />
        </Container>
      </section>

      <section className="bg-ink py-16 text-paper sm:py-24">
        <Container className="flex flex-col items-start gap-8 sm:flex-row sm:items-end sm:justify-between">
          <Heading inverse title="Ready when you are." intro="Choose your style, add your postcode and pick a time that suits you." />
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="#check" variant="inverse" size="lg">
              Check my postcode
            </ButtonLink>
            <ButtonLink href="/book" size="lg">
              Book now
            </ButtonLink>
          </div>
        </Container>
      </section>

      <BookBar summary={summary} nextFree={nextFree} whatsapp={whatsapp} />
    </>
  );
}
