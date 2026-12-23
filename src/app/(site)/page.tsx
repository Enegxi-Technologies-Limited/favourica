import type { Metadata } from "next";
import { pageMetadata } from "@/config/seo";
import type { ReactNode } from "react";
import { BookBar } from "@/components/site/book-bar";
import { Reveal, Stagger, StaggerItem } from "@/components/motion";
import { Faq } from "@/components/site/faq";
import { RatingLine, reviewCount, ReviewWall } from "@/components/site/reviews";
import { Stars } from "@/components/ui/stars";
import { HeroPhotos } from "@/components/site/hero-photos";
import { ServiceImage } from "@/components/site/service-image";
import { whatsappLink } from "@/components/site/social";
import { fromPrice, photographedFirst, StyleCard } from "@/components/site/style-card";
import { ArrowLink, ButtonLink } from "@/components/ui/button";
import { Container, Heading } from "@/components/ui/primitives";
import { describeWeeklyHours } from "@/domain/availability";
import { typicalDuration } from "@/domain/catalogue";
import { formatPence } from "@/domain/money";
import { nextFreeDay } from "@/server/availability";
import { getCatalogue } from "@/server/catalogue";
import { getPublishedReviews } from "@/server/reviews";
import { getBusiness } from "@/server/settings";

export const metadata: Metadata = pageMetadata({
  title: "Braids in Derby & Burton | Knotless, Box & Fulani Braids | Favourica",
  absoluteTitle: true,
  description:
    "Braiding studio in Derby & Burton upon Trent. Knotless, box and Fulani braids, cornrows and locs, at the studio or in your home. See your exact price and book online in minutes.",
  path: "/",
});

const STEPS = [
  ["Build your look", "Choose your style, size, length and finish. The price changes as you go, so there are no surprises later."],
  ["Studio or home", "Come to the studio, or pop in your postcode and we'll show you the travel fee before you pay."],
  ["Pick a time", "You'll only see times long enough for your whole appointment, so you can pick one and you're booked in."],
];

// The styles whose photos open the homepage, in order. Any without a photo is skipped.
const HERO_STYLES = ["fulani-braids", "cornrows", "box-braids", "knotless-braids"];

// The newest reviews on the homepage; the rest are on /reviews.
const HOME_REVIEWS = 6;

// One featured tile (two columns by two rows) plus eight more fills three rows of four.
const GALLERY_SIZE = 9;

export default async function HomePage() {
  const [catalogue, { settings, hours }, { reviews, summary }] = await Promise.all([getCatalogue(), getBusiness(), getPublishedReviews()]);
  const services = catalogue.flatMap((c) => c.services);
  const styles = photographedFirst(services);
  const nextFree = await nextFreeDay(typicalDuration(services));
  const heroPhotos = HERO_STYLES.flatMap((slug) => {
    const style = services.find((s) => s.slug === slug);
    return style?.photoUrl ? [{ name: style.name, slug, photoUrl: style.photoUrl, price: fromPrice(style) }] : [];
  });
  const openingHours = describeWeeklyHours(hours).find((line) => !line.endsWith("Closed"));
  const promises = [
    ["Full price before you pay", "Style, size, length and travel, all added up as you choose."],
    ["At the studio or at home", `Anywhere within ${settings.maxRadiusMiles} miles of ${settings.serviceArea}.`],
    [`Free to move up to ${settings.cancellationWindowHours} hours before`, "Plans change. Pick a new time online, no messages needed."],
  ] as const;
  const faqs: [string, ReactNode][] = [
    ["Do I need to bring my own hair?", "Yes, prices don't include hair. As soon as you book we tell you how many packs to buy and which kind works best for your style."],
    ["Can I change my appointment?", `Yes. You can move it to another time online for free, up to ${settings.cancellationWindowHours} hours before.`],
    [
      "Can you come to my home?",
      `Yes, anywhere within ${settings.maxRadiusMiles} miles of ${settings.serviceArea}. Put in your postcode when you book and you'll see the travel fee before you pay${settings.homeMinSpendPence > 0 ? `. Home appointments start from ${formatPence(settings.homeMinSpendPence)}` : ""}.`,
    ],
    [
      "What if I can't find my style?",
      "Pick the closest one and tell us what you'd like in the notes, or send us a message with a photo. We'll give you a price before you pay anything.",
    ],
  ];

  return (
    <>
      <section className="relative lg:flex lg:min-h-[min(calc(100svh-4rem),50rem)] lg:items-center">
        <div className="relative h-[36svh] min-h-64 sm:h-[46svh] overflow-hidden lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-1/2">
          {heroPhotos.length > 0 ? <HeroPhotos photos={heroPhotos} /> : <ServiceImage name={styles[0].name} photoUrl={styles[0].photoUrl} sizes="(min-width: 1024px) 50vw, 100vw" priority />}
        </div>
        <Container className="py-9 sm:py-14">
          <div className="lg:w-1/2 lg:pr-12">
            {/* The small line sits inside the h1 so the page's main heading names the place, as local searches do. */}
            <h1 className="text-[2.5rem] leading-[1.08] motion-safe:animate-rise sm:text-6xl">
              <span className="mb-4 block font-sans text-base font-medium tracking-normal text-muted">Braiding studio in {settings.serviceArea}</span>
              Beautiful braids, done in complete <em className="text-coral-dark not-italic">comfort</em>.
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted motion-safe:animate-rise motion-safe:[animation-delay:120ms]">
              Sit back and relax while we create a style you&apos;ll love, at the studio or in your own home. Choose your look, see the price and book in 5 minutes.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3 motion-safe:animate-rise motion-safe:[animation-delay:220ms]">
              <ButtonLink href="/book" size="lg">
                Book an appointment
              </ButtonLink>
              <ArrowLink href="/services">See prices</ArrowLink>
            </div>
            {summary && (
              <a href="#reviews" className="mt-8 inline-block">
                <RatingLine summary={summary} />
              </a>
            )}
          </div>
        </Container>
      </section>

      <section aria-label="What you can count on" className="border-y border-line">
        <Container>
          <Stagger className="grid divide-line sm:grid-cols-3 sm:divide-x">
            {promises.map(([title, text]) => (
              <StaggerItem key={title} className="flex gap-3 border-b border-line py-5 last:border-b-0 sm:border-b-0 sm:px-5 sm:first:pl-0">
                <svg aria-hidden viewBox="0 0 20 20" className="mt-0.5 size-5 shrink-0 fill-none stroke-coral-dark stroke-2">
                  <path d="m5 10.5 3 3 7-7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>
                  <span className="block text-sm font-semibold">{title}</span>
                  <span className="mt-0.5 block text-sm leading-relaxed text-muted">{text}</span>
                </span>
              </StaggerItem>
            ))}
          </Stagger>
        </Container>
      </section>

      <section className="py-16 sm:py-24">
        <Container>
          <Reveal className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <Heading
              title="Find your style"
              intro="Tap a style to start building it. Prices shown are where each style starts, before you choose size and length."
            />
            <ArrowLink href="/services">All styles & prices</ArrowLink>
          </Reveal>
          <Stagger className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
            {styles.slice(0, GALLERY_SIZE).map((service, i) => (
              <StaggerItem key={service.id} className={i === 0 ? "lg:col-span-2 lg:row-span-2" : undefined}>
                <StyleCard service={service} featured={i === 0} sizes={i === 0 ? "(min-width: 1024px) 36rem, 50vw" : "(min-width: 1024px) 18rem, 50vw"} />
              </StaggerItem>
            ))}
          </Stagger>
        </Container>
      </section>

      {reviews.length > 0 && (
        <section id="reviews" className="scroll-mt-20 border-t border-line py-16 sm:py-24">
          <Container>
            <Reveal className="mb-10 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
              <Heading title="In our clients' words" intro="Real reviews from people who've sat in the chair, at the studio and at home." />
              {summary && (
                <div className="flex items-center gap-4 lg:justify-end">
                  <p className="font-display text-6xl leading-none">{summary.average.toFixed(1)}</p>
                  <div className="space-y-1 text-sm text-muted">
                    <Stars rating={summary.average} />
                    <p>from {reviewCount(summary.count)}</p>
                  </div>
                </div>
              )}
            </Reveal>
            <Reveal delay={0.1}>
              <ReviewWall reviews={reviews.slice(0, HOME_REVIEWS)} clamp />
            </Reveal>
            <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-3">
              <ButtonLink href="/book">Book your style</ButtonLink>
              {reviews.length > HOME_REVIEWS && <ArrowLink href="/reviews">Read all {reviewCount(reviews.length)}</ArrowLink>}
            </div>
          </Container>
        </section>
      )}

      <section className="border-t border-line py-16 sm:py-24">
        <Container className="grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <Reveal>
            <Heading title="Booked in a couple of minutes" />
          </Reveal>
          <Stagger as="ol" gap={0.12} className="grid gap-8 sm:grid-cols-3 sm:gap-6">
            {STEPS.map(([title, text], i) => (
              <StaggerItem key={title} className="border-t border-ink/20 pt-5">
                <span aria-hidden className="font-display text-5xl leading-none text-coral-dark">
                  {i + 1}
                </span>
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{text}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </Container>
      </section>

      <section className="bg-ink py-16 text-paper sm:py-24">
        <Container>
          <Reveal>
            <Heading title="Come to the studio, or stay in your own chair." inverse className="max-w-2xl" />
          </Reveal>
          <Stagger as="div" gap={0.12} className="mt-12 grid gap-10 sm:grid-cols-2 sm:gap-0 sm:divide-x sm:divide-paper/15">
            <Place title="The studio" note="No extra cost" className="sm:pr-10">
              A calm, private home studio in {settings.serviceArea}. We send the address with your confirmation.
            </Place>
            <Place
              title="Your home"
              note="Travel fee shown upfront"
              className="sm:pl-10"
              action={
                <ArrowLink href="/home-service" className="mt-4 decoration-paper/30">
                  Check my postcode
                </ArrowLink>
              }
            >
              We’ll come to you anywhere around {settings.serviceArea}. Check your postcode and you’ll see the travel fee before you book.
            </Place>
          </Stagger>
        </Container>
      </section>

      <section className="py-16 sm:py-24">
        <Container className="grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <Reveal>
            <Heading title="Good to know before you book" />
          </Reveal>
          <Reveal delay={0.1}>
            <Faq items={faqs} />
          </Reveal>
        </Container>
      </section>

      <section className="bg-blush py-20 sm:py-28">
        <Reveal>
          <Container className="flex flex-col items-start gap-8 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <Heading title="Ready for fresh braids?" intro="Pick your style, see your price and choose a time that suits you." />
              {summary && (
                <p className="mt-4">
                  <RatingLine summary={summary} />
                </p>
              )}
            </div>
            <ButtonLink href="/book" size="lg">
              Book now
            </ButtonLink>
          </Container>
        </Reveal>
      </section>

      <BookBar
        summary={summary}
        nextFree={nextFree}
        whatsapp={settings.whatsappNumber ? whatsappLink(settings.whatsappNumber, "Hi! I have a question before I book.") : undefined}
      />
    </>
  );
}

function Place({ title, note, className, action, children }: { title: string; note: string; className: string; action?: ReactNode; children: ReactNode }) {
  return (
    <StaggerItem as="div" className={className}>
      <p className="text-sm font-medium text-clay">{note}</p>
      <h3 className="mt-2 font-display text-3xl">{title}</h3>
      <p className="mt-3 max-w-md leading-relaxed text-paper/75">{children}</p>
      {action}
    </StaggerItem>
  );
}
