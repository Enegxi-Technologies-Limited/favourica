import "server-only";
import { site } from "@/config/site";
import { socialLinks } from "@/components/site/social";
import { durationRange, startingPrice, type Service } from "@/domain/catalogue";
import { getCatalogue } from "../catalogue";
import { getPublishedReviews } from "../reviews";
import { getBusiness } from "../settings";

// schema.org structured data (JSON-LD) for search engines and AI assistants.
// One business entity with a stable @id; other entities point at it instead of repeating it.

export const BUSINESS_ID = `${site.url}/#business`;
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

const time = (minute: number) => `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
const pounds = (pence: number) => (pence / 100).toFixed(2);
const absolute = (url: string) => (url.startsWith("http") ? url : `${site.url}${url}`);
/** ISO 8601 duration, e.g. 150 → "PT2H30M". */
const isoDuration = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `PT${h ? `${h}H` : ""}${m || !h ? `${m}M` : ""}`;
};

export const servicePath = (service: Pick<Service, "slug">) => `/services/${service.slug}`;

function offerFor(service: Service) {
  if (service.pricingType === "custom") return undefined;
  return {
    "@type": "Offer",
    priceCurrency: "GBP",
    price: pounds(startingPrice(service)),
    priceSpecification: { "@type": "PriceSpecification", priceCurrency: "GBP", minPrice: pounds(startingPrice(service)) },
    availability: "https://schema.org/InStock",
    url: absolute(servicePath(service)),
  };
}

/** One style as a schema.org Service offered by the business. */
export function serviceEntity(service: Service, categoryName: string) {
  const [shortest] = durationRange(service);
  return {
    "@type": "Service",
    "@id": `${absolute(servicePath(service))}#service`,
    name: service.name,
    serviceType: categoryName,
    description: service.description ?? undefined,
    url: absolute(servicePath(service)),
    image: service.photoUrl ? absolute(service.photoUrl) : undefined,
    provider: { "@id": BUSINESS_ID },
    areaServed: site.areas.map((a) => ({ "@type": "City", name: a.name })),
    offers: offerFor(service),
    ...(shortest > 0 && { timeRequired: isoDuration(shortest) }),
  };
}

/** The business itself: a hair salon serving Derby and Burton, at its studio and at clients' homes. */
export async function businessEntity() {
  const [{ settings, hours }, catalogue, { summary }] = await Promise.all([getBusiness(), getCatalogue(), getPublishedReviews()]);
  const services = catalogue.flatMap((c) => c.services.map((s) => ({ service: s, category: c.name })));
  const prices = services.filter(({ service }) => service.pricingType !== "custom").map(({ service }) => startingPrice(service));
  const outward = settings.studioPostcode.trim().split(/\s+/)[0];

  return {
    "@type": ["HairSalon", "LocalBusiness"],
    "@id": BUSINESS_ID,
    name: settings.businessName,
    description: site.description,
    url: site.url,
    logo: absolute("/icon.svg"),
    image: absolute("/opengraph-image"),
    email: settings.contactEmail,
    ...(settings.whatsappNumber && { telephone: `+${settings.whatsappNumber.replace(/\D/g, "")}` }),
    // The studio's street address is only shared with booked clients: publish the area, not the door.
    address: { "@type": "PostalAddress", addressLocality: site.areas[0].name, addressRegion: site.areas[0].region, postalCode: outward, addressCountry: "GB" },
    areaServed: site.areas.map((a) => ({ "@type": "City", name: a.name, containedInPlace: { "@type": "AdministrativeArea", name: a.region } })),
    ...(prices.length && { priceRange: `From £${Math.min(...prices) / 100}` }),
    currenciesAccepted: "GBP",
    paymentAccepted: "Card, Cash, Bank transfer",
    openingHoursSpecification: hours.map((h) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: `https://schema.org/${DAYS[h.weekday % 7]}`,
      opens: time(h.openMinute),
      closes: time(h.closeMinute),
    })),
    sameAs: socialLinks(settings)
      .filter((l) => l.label !== "WhatsApp")
      .map((l) => l.href),
    ...(summary && { aggregateRating: { "@type": "AggregateRating", ratingValue: summary.average, reviewCount: summary.count, bestRating: 5, worstRating: 1 } }),
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Braiding services",
      itemListElement: catalogue.map((c) => ({
        "@type": "OfferCatalog",
        name: c.name,
        itemListElement: c.services.map((s) => ({ "@type": "Offer", ...offerFor(s), itemOffered: { "@id": `${absolute(servicePath(s))}#service`, "@type": "Service", name: s.name } })),
      })),
    },
  };
}

export const websiteEntity = () => ({
  "@type": "WebSite",
  "@id": `${site.url}/#website`,
  name: site.name,
  url: site.url,
  inLanguage: "en-GB",
  publisher: { "@id": BUSINESS_ID },
});

/** Breadcrumbs from the home page, e.g. Home › Services › Knotless braids. */
export const breadcrumbs = (trail: { name: string; path: string }[]) => ({
  "@type": "BreadcrumbList",
  itemListElement: [{ name: "Home", path: "/" }, ...trail].map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, item: absolute(t.path) })),
});

/** Questions and answers, e.g. the booking policies. */
export const faqPage = (items: { question: string; answer: string }[]) => ({
  "@type": "FAQPage",
  mainEntity: items.map((i) => ({ "@type": "Question", name: i.question, acceptedAnswer: { "@type": "Answer", text: i.answer } })),
});
