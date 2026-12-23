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
  summary: RatingSummary;
  /** The newest review, to quote beside the style. */
  latest: R;
}

/** Rating and newest review per style, from reviews listed newest first. */
export function proofByStyle<R extends { rating: number; styleId: string | null }>(reviews: R[]): Record<string, StyleProof<R>> {
  const grouped: Record<string, R[]> = {};
  for (const r of reviews) if (r.styleId) (grouped[r.styleId] ??= []).push(r);
  return Object.fromEntries(Object.entries(grouped).map(([id, list]) => [id, { summary: ratingSummary(list.map((r) => r.rating))!, latest: list[0] }]));
}
