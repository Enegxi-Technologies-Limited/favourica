import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/site/json-ld";
import { ReviewWall } from "@/components/site/reviews";
import { ServicePrices } from "@/components/site/service-prices";
import { fromPrice } from "@/components/site/style-card";
import { ArrowLink, ButtonLink } from "@/components/ui/button";
import { Container, Heading } from "@/components/ui/primitives";
import { pageMetadata } from "@/config/seo";
import { site } from "@/config/site";
import { durationRange, type Category, type Service } from "@/domain/catalogue";
import { formatPence } from "@/domain/money";
import { proofByStyle } from "@/domain/reviews";
import { formatDurationRange } from "@/domain/time";
import { getCatalogue } from "@/server/catalogue";
import { getPublishedReviews } from "@/server/reviews";
import { breadcrumbs, faqPage, serviceEntity, servicePath } from "@/server/seo/structured-data";
import { getBusiness } from "@/server/settings";

/** One page per style, so each can be found on its own ("knotless braids Derby"). */
export async function generateStaticParams() {
  const catalogue = await getCatalogue();
  return catalogue.flatMap((c) => c.services.map((s) => ({ slug: s.slug })));
}

async function findBySlug(slug: string): Promise<{ service: Service; category: Category; related: Service[] } | undefined> {
  const catalogue = await getCatalogue();
  for (const category of catalogue) {
    const service = category.services.find((s) => s.slug === slug);
    if (service) {
      const related = catalogue.flatMap((c) => c.services).filter((s) => s.id !== service.id && s.pricingType !== "custom");
      return { service, category, related: related.slice(0, 4) };
    }
  }
}

const summaryLine = (service: Service) => {
  const price = fromPrice(service);
  const takes = formatDurationRange(durationRange(service));
  return [price && `From ${price}`, takes?.replace(/^About /, "about ")].filter(Boolean).join(", ");
};

export async function generateMetadata({ params }: PageProps<"/services/[slug]">): Promise<Metadata> {
  const found = await findBySlug((await params).slug);
  if (!found) return {};
  const { service } = found;
  const lead = summaryLine(service);
  return pageMetadata({
    title: `${service.name} in ${site.areaLabel}`,
    description: `${service.name} in ${site.areaLabel}${lead ? `. ${lead}` : ""}. ${service.description ?? ""} See your exact price and book online, at the studio or at home.`
      .replace(/\s+/g, " ")
      .trim(),
    path: servicePath(service),
    image: service.photoUrl,
  });
}

export default async function ServicePage({ params }: PageProps<"/services/[slug]">) {
  const found = await findBySlug((await params).slug);
  if (!found) notFound();
  const { service, category, related } = found;
  const [{ settings }, { reviews }] = await Promise.all([getBusiness(), getPublishedReviews()]);
  const styleReviews = reviews.filter((r) => r.styleId === service.id);
  const proof = proofByStyle(reviews)[service.id];
  const takes = formatDurationRange(durationRange(service));
  const price = fromPrice(service);

  // Plain answers to what people ask before booking; also published as FAQ structured data.
  const faqs = [
    price && { question: `How much do ${service.name.toLowerCase()} cost in ${site.areaLabel}?`, answer: `${service.name} start from ${price}. Your exact price depends on the size, length and extras you choose, and you see it before you pay. Braiding hair is not included.` },
    takes && { question: `How long do ${service.name.toLowerCase()} take?`, answer: `${takes}, depending on the size and length you choose.` },
    service.hairAdvice && { question: "What hair do I need to bring?", answer: service.hairAdvice },
    { question: "Can you do this at my home?", answer: `Yes. We come to you across ${settings.serviceArea} and nearby. Enter your postcode when you book to see the travel fee.` },
    { question: "How do I book?", answer: `Book online in a couple of minutes and pay a ${formatPence(settings.depositPence)} deposit, or the full price, to secure your time. The deposit comes off your total.` },
  ].filter((f): f is { question: string; answer: string } => Boolean(f));

  return (
    <>
      <JsonLd
        data={[
          serviceEntity(service, category.name),
          breadcrumbs([
            { name: "Services & prices", path: "/services" },
            { name: service.name, path: servicePath(service) },
          ]),
          faqPage(faqs),
        ]}
      />

      <header className="border-b border-line">
        <Container className="pt-10 pb-8 sm:pt-16 sm:pb-12">
          <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted">
            <ol className="flex flex-wrap items-center gap-1.5">
              <li>
                <Link href="/services" className="hover:text-ink">
                  Services & prices
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li aria-current="page" className="text-ink">
                {service.name}
              </li>
            </ol>
          </nav>
          <Heading
            as="h1"
            eyebrow={`${category.name} · ${site.areaLabel}`}
            title={`${service.name} in ${site.areaLabel}`}
            intro={<p>At our studio or in your own home. Choose your size and length to see your exact price, then book in a couple of minutes.</p>}
          />
        </Container>
      </header>

      <Container className="py-12 sm:py-16">
        <ServicePrices service={service} showName={false} proof={proof} />
      </Container>

      {styleReviews.length > 0 && (
        <section className="border-t border-line py-12 sm:py-16">
          <Container>
            <Heading eyebrow="Reviews" title={`What clients say about their ${service.name.toLowerCase()}`} />
            <div className="mt-8">
              <ReviewWall reviews={styleReviews.slice(0, 6)} clamp />
            </div>
          </Container>
        </section>
      )}

      <section className="border-t border-line bg-shell/40 py-12 sm:py-16">
        <Container className="grid gap-8 lg:grid-cols-[16rem_1fr] lg:gap-12">
          <h2 className="text-3xl leading-tight">Good to know</h2>
          <dl className="max-w-prose divide-y divide-line">
            {faqs.map((f) => (
              <div key={f.question} className="py-5 first:pt-0">
                <dt className="font-semibold">{f.question}</dt>
                <dd className="mt-1.5 leading-relaxed text-muted">{f.answer}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      {related.length > 0 && (
        <section className="border-t border-line py-12 sm:py-16">
          <Container>
            <h2 className="text-3xl leading-tight">Other styles</h2>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((s) => (
                <li key={s.id}>
                  <Link href={servicePath(s)} className="flex h-full flex-col rounded-card border border-line bg-white p-4 transition hover:border-ink">
                    <span className="font-display text-xl">{s.name}</span>
                    <span className="mt-1 text-sm text-muted">{summaryLine(s)}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3">
              <ButtonLink href={`/book?service=${service.slug}`}>{service.pricingType === "custom" ? "Send a request" : `Book ${service.name.toLowerCase()}`}</ButtonLink>
              <ArrowLink href="/services">See all prices</ArrowLink>
            </div>
          </Container>
        </section>
      )}
    </>
  );
}
