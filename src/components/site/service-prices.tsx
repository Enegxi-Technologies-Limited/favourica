import { durationRange, optionsOfKind, type Service, type ServiceOption } from "@/domain/catalogue";
import { formatPence } from "@/domain/money";
import type { StyleProof } from "@/domain/reviews";
import { formatDurationRange } from "@/domain/time";
import type { PublicReview } from "@/server/reviews";
import Link from "next/link";
import { ArrowLink, ButtonLink } from "../ui/button";
import { Amount } from "../ui/primitives";
import { Stars } from "../ui/stars";
import { reviewCount } from "./reviews";
import { ServiceImage } from "./service-image";
import { fromPrice } from "./style-card";

function PriceRows({ title, options, prefix = "" }: { title: string; options: ServiceOption[]; prefix?: string }) {
  if (!options.length) return null;
  return (
    <div>
      <h4 className="text-eyebrow text-muted">{title}</h4>
      <ul className="mt-2 divide-y divide-line border-y border-line text-sm">
        {options.map((o) => (
          <li key={o.id} className="flex items-baseline justify-between gap-4 py-2.5">
            <span>
              {o.label}
              {o.description && <span className="block text-xs text-muted">{o.description}</span>}
            </span>
            {o.pricePence || !prefix ? (
              <Amount className="shrink-0 text-base">{`${prefix}${formatPence(o.pricePence)}`}</Amount>
            ) : (
              <span className="shrink-0 text-sm text-muted">Included</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** What clients say about this style: its rating and the newest review, quoted. */
function Proof({ proof }: { proof: StyleProof<PublicReview> }) {
  return (
    <figure className="mt-4 max-w-prose rounded-card bg-shell/60 px-4 py-3">
      <figcaption className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
        <Stars rating={proof.summary?.average ?? proof.latest.rating} className="size-3.5" />
        {proof.summary && <span className="font-semibold text-ink">{proof.summary.average.toFixed(1)}</span>}
        <span>
          {proof.summary && `from ${reviewCount(proof.summary.count)} · `}
          {proof.latest.name}
        </span>
      </figcaption>
      <blockquote className="mt-1.5 line-clamp-3 text-sm leading-relaxed">&ldquo;{proof.latest.body}&rdquo;</blockquote>
    </figure>
  );
}

/**
 * The full price list for one service, generated from its options – never hard-coded.
 * `showName` is off when the service is the only one in a category of the same name.
 */
export function ServicePrices({
  service,
  showName = true,
  proof,
  detailsHref,
}: {
  service: Service;
  showName?: boolean;
  proof?: StyleProof<PublicReview>;
  /** The style's own page, linked from its name and beside the Book button (omit on that page itself). */
  detailsHref?: string;
}) {
  const price = fromPrice(service);
  const hasOptions = service.options.length > 0;
  const takes = formatDurationRange(durationRange(service));

  return (
    <article className="grid grid-cols-[6.5rem_1fr] gap-x-5 gap-y-6 sm:grid-cols-[13rem_1fr] sm:grid-rows-[auto_1fr] sm:gap-x-10">
      <div className="relative aspect-[4/5] self-start overflow-hidden rounded-card sm:row-span-2">
        <ServiceImage name={service.name} photoUrl={service.photoUrl} sizes="(min-width: 640px) 13rem, 6.5rem" captioned />
      </div>

      <div>
        {showName && (
          <h3 className="font-display text-2xl leading-tight">
            {detailsHref ? (
              <Link href={detailsHref} className="hover:underline hover:decoration-ink/30 hover:underline-offset-4">
                {service.name}
              </Link>
            ) : (
              service.name
            )}
          </h3>
        )}
        <p className={`text-sm text-muted ${showName ? "mt-1" : ""}`}>
          {price ? (
            <>
              from <Amount className="text-2xl text-ink">{price}</Amount>
            </>
          ) : (
            <span className="font-display text-2xl text-ink">Price on request</span>
          )}
        </p>
        {service.description && <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted">{service.description}</p>}
        {takes && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-muted">
            <svg aria-hidden viewBox="0 0 20 20" className="size-4 fill-none stroke-current stroke-[1.5]">
              <circle cx="10" cy="10" r="7" />
              <path d="M10 6v4l2.5 1.5" strokeLinecap="round" />
            </svg>
            {takes}
          </p>
        )}
        {service.pricingType === "from" && <p className="mt-2 text-sm leading-relaxed text-muted">Final price confirmed by Favourica before you pay anything.</p>}
        {proof && <Proof proof={proof} />}
      </div>

      <div className="col-span-2 space-y-6 sm:col-span-1 sm:col-start-2">
        {hasOptions && (
          <div className="grid gap-6 sm:grid-cols-2 sm:gap-x-8">
            <PriceRows title="Size" options={optionsOfKind(service, "size")} />
            <PriceRows title="Length" options={optionsOfKind(service, "length")} prefix="+" />
            <PriceRows title="Braids" options={optionsOfKind(service, "count")} />
            <PriceRows title="Extras" options={optionsOfKind(service, "extra")} prefix="+" />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <ButtonLink href={`/book?service=${service.slug}`} size="sm" className="max-sm:w-full">
            {service.pricingType === "custom" ? "Send a request" : `Book ${service.name.toLowerCase()}`}
          </ButtonLink>
          {detailsHref && <ArrowLink href={detailsHref}>About {service.name.toLowerCase()}</ArrowLink>}
        </div>
      </div>
    </article>
  );
}
