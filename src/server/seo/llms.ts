import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { socialLinks } from "@/components/site/social";
import { site } from "@/config/site";
import { describeWeeklyHours } from "@/domain/availability";
import { durationRange, optionsOfKind, startingPrice, type Service } from "@/domain/catalogue";
import { formatPence } from "@/domain/money";
import { formatDurationRange } from "@/domain/time";
import { CATALOGUE_TAG, getCatalogue } from "../catalogue";
import { getPublishedReviews, REVIEWS_TAG } from "../reviews";
import { BUSINESS_TAG, getBusiness } from "../settings";
import { servicePath } from "./structured-data";

const url = (path: string) => `${site.url}${path}`;
const money = (pence: number) => formatPence(pence);

function priceList(service: Service): string[] {
  const lines: string[] = [];
  const row = (title: string, kind: Parameters<typeof optionsOfKind>[1], prefix = "") => {
    const options = optionsOfKind(service, kind);
    if (options.length) lines.push(`  - ${title}: ${options.map((o) => `${o.label} ${o.pricePence ? `${prefix}${money(o.pricePence)}` : prefix ? "included" : money(0)}`).join(", ")}`);
  };
  row("Sizes", "size");
  row("Lengths", "length", "+");
  row("Number of braids", "count");
  row("Extras", "extra", "+");
  return lines;
}

function serviceBlock(service: Service): string {
  const takes = formatDurationRange(durationRange(service));
  const price =
    service.pricingType === "custom"
      ? "price on request (send an enquiry)"
      : `from ${money(startingPrice(service))}${service.pricingType === "from" ? " (final price confirmed before payment)" : ""}`;
  return [
    `- [${service.name}](${url(servicePath(service))}): ${price}${takes ? `; ${takes.toLowerCase()}` : ""}.${service.description ? ` ${service.description}` : ""}`,
    ...priceList(service),
    ...(service.hairAdvice ? [`  - Hair to bring: ${service.hairAdvice}`] : []),
  ].join("\n");
}

/**
 * /llms.txt (llmstxt.org): a plain-Markdown briefing on the business for AI assistants, built from the
 * live catalogue and settings so it always matches the website. Rebuilt whenever the owner edits them.
 */
export async function llmsTxt(): Promise<string> {
  "use cache";
  cacheLife("days");
  cacheTag(CATALOGUE_TAG, BUSINESS_TAG, REVIEWS_TAG);

  const [{ settings: s, hours, zones, policies }, catalogue, { summary }] = await Promise.all([getBusiness(), getCatalogue(), getPublishedReviews()]);
  const social = socialLinks(s);

  return `# ${s.businessName}

> ${s.businessName} is a hair braiding business in ${site.areas.map((a) => `${a.name} (${a.region})`).join(" and ")}, England. It offers knotless, box and Fulani braids, cornrows, locs, and men's and children's styles, at a private studio or as a mobile service in clients' homes. Clients see the exact price before booking and book online with a ${money(s.depositPence)} deposit.

## Key facts

- Area: ${s.serviceArea} (${site.areas.map((a) => a.name).join(", ")}), United Kingdom. Home visits within ${s.maxRadiusMiles} miles${s.homeMinSpendPence ? ` (minimum spend ${money(s.homeMinSpendPence)})` : ""}.
- Opening hours (UK time): ${describeWeeklyHours(hours).join("; ")}.
- Booking: online at ${url("/book")}. Choose a style, size and length, see the full price, pick a time, then pay a ${money(s.depositPence)} deposit or the full price online. The deposit comes off the total; any balance is paid on the day. Only the deposit is non-refundable.
- Prices do not include braiding hair. Each booking says how many packs to bring.
- Rescheduling is free up to ${s.cancellationWindowHours} hours before the appointment. Deposits are not refunded on cancellation.
- The studio's street address is shared with clients when they book.${summary ? `\n- Client reviews: ${summary.average.toFixed(1)} out of 5 from ${summary.count} ${summary.count === 1 ? "review" : "reviews"} (${url("/reviews")}).` : ""}

## Services and prices

${catalogue.map((c) => `### ${c.name}\n\n${c.services.map(serviceBlock).join("\n")}`).join("\n\n")}

## Home service

${zones.map((z) => `- ${z.name}: ${z.model === "comfort" ? `flat ${money(z.fixedFeePence)} travel fee` : `${money(z.callOutPence)} call-out plus ${money(z.perMilePence)} per mile, there and back`}`).join("\n")}
- Exact fee for any postcode: ${url("/home-service")}

## Booking policies

${policies.map((p) => `- ${p.title}: ${p.body}`).join("\n")}

## Contact

- Email: ${s.contactEmail}
${social.map((l) => `- ${l.label}: ${l.href}`).join("\n")}

## Pages

- [Services & prices](${url("/services")}): the full price list
- [Book an appointment](${url("/book")})
- [Home service](${url("/home-service")}): travel fees by postcode
- [Reviews](${url("/reviews")})
- [Policies & FAQ](${url("/policies")})
- [Contact](${url("/contact")})

## Optional

- [Terms & conditions](${url("/terms")})
- [Privacy policy](${url("/privacy")})
- [Cookie policy](${url("/cookies")})
`;
}
