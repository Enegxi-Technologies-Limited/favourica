/** Where the owner got a review from; shown in small print under it. */
export const REVIEW_SOURCES = ["Website", "In person", "Instagram", "TikTok", "Google", "WhatsApp"] as const;

export const RATINGS = [5, 4, 3, 2, 1] as const;

export interface RatingSummary {
  /** Rounded to one decimal place, e.g. 4.8. */
  average: number;
  count: number;
}

export function ratingSummary(ratings: number[]): RatingSummary | null {
  if (!ratings.length) return null;
  const average = ratings.reduce((sum, r) => sum + r, 0) / ratings.length;
  return { average: Math.round(average * 10) / 10, count: ratings.length };
}

/** An average from a handful of reviews says little and looks thin, so visitors see one only from this many. */
export const MIN_PUBLIC_REVIEWS = 5;

/** The rating to show visitors, or null while there are too few reviews. */
export function publicRating(ratings: number[]): RatingSummary | null {
  return ratings.length >= MIN_PUBLIC_REVIEWS ? ratingSummary(ratings) : null;
}

/** "Amara Test" → "Amara T.": enough to feel real without publishing a full name. */
export function publicName(name: string): string {
  const [first, ...rest] = name.trim().split(/\s+/);
  const last = rest.at(-1);
  return last ? `${first} ${last[0].toUpperCase()}.` : first;
}

/** The first (newest) photo per style from reviews listed newest first. */
export function latestPhotoByStyle(reviews: { serviceId: string | null; photoUrl: string | null }[]): Map<string, string> {
  const photos = new Map<string, string>();
  for (const r of reviews) if (r.serviceId && r.photoUrl && !photos.has(r.serviceId)) photos.set(r.serviceId, r.photoUrl);
  return photos;
}

export interface StyleProof<R> {
  /** Null while the style has too few reviews for an average. */
  summary: RatingSummary | null;
  /** The newest review, to quote beside the style. */
  latest: R;
}

/** Public rating and newest review per style, from reviews listed newest first. */
export function proofByStyle<R extends { rating: number; styleId: string | null }>(reviews: R[]): Record<string, StyleProof<R>> {
  const grouped: Record<string, R[]> = {};
  for (const r of reviews) if (r.styleId) (grouped[r.styleId] ??= []).push(r);
  return Object.fromEntries(Object.entries(grouped).map(([id, list]) => [id, { summary: publicRating(list.map((r) => r.rating)), latest: list[0] }]));
}
