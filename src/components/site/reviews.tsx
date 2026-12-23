import Image from "next/image";
import Link from "next/link";
import type { RatingSummary } from "@/domain/reviews";
import { formatDateKey } from "@/domain/time";
import type { PublicReview } from "@/server/reviews";
import { Stars } from "../ui/stars";

export const reviewCount = (n: number) => `${n} ${n === 1 ? "review" : "reviews"}`;

/** "★★★★★ 4.9 from 38 reviews", for the hero and calls to action. */
export function RatingLine({ summary, inverse = false }: { summary: RatingSummary; inverse?: boolean }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
      <Stars rating={summary.average} />
      <span className="font-semibold">{summary.average.toFixed(1)}</span>
      <span className={inverse ? "text-paper/70" : "text-muted"}>from {reviewCount(summary.count)}</span>
    </span>
  );
}

/** One client review: their words first, then who, which style and when. */
export function ReviewCard({ review, clamp = false }: { review: PublicReview; clamp?: boolean }) {
  return (
    <figure className="overflow-hidden rounded-card border border-line bg-white">
      {review.photoUrl && (
        <div className="relative aspect-[4/3] bg-shell">
          <Image src={review.photoUrl} alt={review.style ? `${review.style.name} by Favourica` : ""} fill sizes="(min-width: 1024px) 24rem, (min-width: 640px) 50vw, 100vw" className="object-cover" />
        </div>
      )}
      <div className="p-6">
        <Stars rating={review.rating} />
        <blockquote className={`mt-4 leading-relaxed ${clamp ? "line-clamp-6" : ""}`}>
          <p className="whitespace-pre-line">{review.body}</p>
        </blockquote>
        <figcaption className="mt-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-t border-line pt-4 text-sm">
          <span>
            <span className="block font-semibold">{review.name}</span>
            <span className="text-xs text-muted">{[review.source, formatDateKey(review.reviewedOn, "MMMM yyyy")].filter(Boolean).join(" · ")}</span>
          </span>
          {review.style &&
            (review.style.slug ? (
              <Link
                href={`/book?service=${review.style.slug}`}
                className="rounded-full bg-shell px-3 py-1 text-xs font-semibold text-coral-deep transition hover:bg-coral-dark hover:text-white"
              >
                {review.style.name} <span aria-hidden>→</span>
              </Link>
            ) : (
              <span className="rounded-full bg-sand px-3 py-1 text-xs font-semibold text-muted">{review.style.name}</span>
            ))}
        </figcaption>
      </div>
    </figure>
  );
}

/** Reviews laid out as a masonry of cards, so short and long ones sit together neatly. */
export function ReviewWall({ reviews, clamp = false }: { reviews: PublicReview[]; clamp?: boolean }) {
  return (
    <ul className="gap-5 sm:columns-2 lg:columns-3">
      {reviews.map((r) => (
        <li key={r.id} className="mb-5 break-inside-avoid">
          <ReviewCard review={r} clamp={clamp} />
        </li>
      ))}
    </ul>
  );
}
