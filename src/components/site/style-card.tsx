import Link from "next/link";
import { startingPrice, type Service } from "@/domain/catalogue";
import { formatPence } from "@/domain/money";
import { Amount } from "../ui/primitives";
import { ServiceImage } from "./service-image";

/** "£50", or null for styles priced by quote. */
export const fromPrice = (service: Service) => (service.pricingType === "custom" ? null : formatPence(startingPrice(service)));

/** Styles with an uploaded photo first, keeping catalogue order within each group, so real work leads. */
export const photographedFirst = (services: Service[]) => [...services].sort((a, b) => Number(!a.photoUrl) - Number(!b.photoUrl));

/**
 * A portrait lookbook tile: image, name and price. The wrapper (a link or a button) must be a
 * `group` so the tile can respond to hover, and supplies `selected` when it's a choice.
 * `featured` lets the image grow on large screens to fill a taller wrapper (a flex column) instead of keeping 4:5.
 */
export function StyleTile({
  name,
  photoUrl,
  price,
  sizes,
  priority,
  selected = false,
  featured = false,
}: {
  name: string;
  photoUrl: string | null;
  price: string | null;
  sizes: string;
  priority?: boolean;
  selected?: boolean;
  featured?: boolean;
}) {
  return (
    <>
      <span
        className={`relative block aspect-[4/5] overflow-hidden rounded-card ring-offset-2 ring-offset-paper transition ${featured ? "lg:aspect-auto lg:min-h-0 lg:flex-1" : ""} ${selected ? "ring-2 ring-coral-dark" : "group-hover:ring-1 group-hover:ring-ink/30"}`}
      >
        <ServiceImage name={name} photoUrl={photoUrl} sizes={sizes} priority={priority} captioned />
      </span>
      <span className="mt-3 block border-t border-line pt-2.5">
        <span className="block font-display text-lg leading-snug">{name}</span>
        <span className="mt-0.5 block text-sm text-muted">
          {price ? (
            <>
              from <Amount className="text-base text-ink">{price}</Amount>
            </>
          ) : (
            "Price on request"
          )}
        </span>
      </span>
    </>
  );
}

/**
 * A service tile linking into the Style Builder with the service pre-selected.
 * `featured` fills a large-screen grid cell spanning two columns and two rows (the parent sets the span).
 */
export function StyleCard({ service, sizes, priority, featured = false }: { service: Service; sizes: string; priority?: boolean; featured?: boolean }) {
  return (
    <Link href={`/book?service=${service.slug}`} className={`group block rounded-card ${featured ? "lg:flex lg:h-full lg:flex-col" : ""}`}>
      <StyleTile
        name={service.name}
        photoUrl={service.photoUrl}
        price={fromPrice(service)}
        sizes={sizes}
        priority={priority}
        featured={featured}
      />
    </Link>
  );
}
