import "server-only";
import { desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { publicName, publicRating, type RatingSummary } from "@/domain/reviews";
import { db, schema } from "../db";

/** Cache tag invalidated whenever the owner adds, edits or hides a review. */
export const REVIEWS_TAG = "reviews";

const { reviews, services } = schema;

export interface PublicReview {
  id: string;
  name: string;
  rating: number;
  body: string;
  styleId: string | null;
  source: string | null;
  photoUrl: string | null;
  reviewedOn: string;
  /** The style reviewed; `slug` is null once the style is hidden, so it can't be booked. */
  style: { name: string; slug: string | null } | null;
}

/** Published reviews, newest first, with the rating across all of them once there are enough. */
export async function getPublishedReviews(): Promise<{ reviews: PublicReview[]; summary: RatingSummary | null }> {
  "use cache";
  cacheLife("days");
  cacheTag(REVIEWS_TAG);

  const rows = await db
    .select({ review: reviews, styleName: services.name, styleSlug: services.slug, styleActive: services.active })
    .from(reviews)
    .leftJoin(services, eq(services.id, reviews.serviceId))
    .where(eq(reviews.published, true))
    .orderBy(desc(reviews.reviewedOn), desc(reviews.createdAt));

  return {
    summary: publicRating(rows.map((r) => r.review.rating)),
    reviews: rows.map(({ review: r, styleName, styleSlug, styleActive }) => ({
      id: r.id,
      name: publicName(r.clientName),
      rating: r.rating,
      body: r.body,
      styleId: r.serviceId,
      source: r.source,
      photoUrl: r.photoUrl,
      reviewedOn: r.reviewedOn,
      style: styleName ? { name: styleName, slug: styleActive ? styleSlug : null } : null,
    })),
  };
}
