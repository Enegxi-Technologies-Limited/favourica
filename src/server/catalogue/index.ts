import "server-only";
import { and, asc, desc, eq, isNotNull } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import type { Category, Service } from "@/domain/catalogue";
import { latestPhotoByStyle } from "@/domain/reviews";
import { db, schema } from "../db";
import { REVIEWS_TAG } from "../reviews";

/** Cache tag invalidated whenever the owner edits services, options or prices. */
export const CATALOGUE_TAG = "catalogue";

const { categories, services, serviceOptions, serviceVariants, reviews } = schema;

/**
 * The public catalogue: active categories, services, options and variants. A style without
 * its own photo shows the newest published review photo of it, so real client work fills the gaps.
 */
export async function getCatalogue(): Promise<Category[]> {
  "use cache";
  cacheLife("days");
  cacheTag(CATALOGUE_TAG, REVIEWS_TAG);

  const [cats, svcs, opts, variants, reviewPhotos] = await Promise.all([
    db.select().from(categories).where(eq(categories.active, true)).orderBy(asc(categories.sortOrder)),
    db.select().from(services).where(eq(services.active, true)).orderBy(asc(services.sortOrder)),
    db.select().from(serviceOptions).where(eq(serviceOptions.active, true)).orderBy(asc(serviceOptions.sortOrder)),
    db.select().from(serviceVariants).where(eq(serviceVariants.active, true)),
    db
      .select({ serviceId: reviews.serviceId, photoUrl: reviews.photoUrl })
      .from(reviews)
      .where(and(eq(reviews.published, true), isNotNull(reviews.photoUrl), isNotNull(reviews.serviceId)))
      .orderBy(desc(reviews.reviewedOn), desc(reviews.createdAt)),
  ]);
  const reviewPhoto = latestPhotoByStyle(reviewPhotos);

  const activeOptionIds = new Set(opts.map((o) => o.id));

  const toService = (s: (typeof svcs)[number]): Service => ({
    id: s.id,
    slug: s.slug,
    categoryId: s.categoryId,
    name: s.name,
    description: s.description,
    photoUrl: s.photoUrl ?? reviewPhoto.get(s.id) ?? null,
    pricingType: s.pricingType,
    basePricePence: s.basePricePence,
    baseDurationMin: s.baseDurationMin,
    hairAdvice: s.hairAdvice,
    options: opts
      .filter((o) => o.serviceId === s.id)
      .map(({ id, kind, label, description, pricePence, durationMin, hairPacks, groupKey }) => ({
        id, kind, label, description, pricePence, durationMin, hairPacks, groupKey,
      })),
    variants: variants
      .filter((v) => v.serviceId === s.id && activeOptionIds.has(v.sizeOptionId) && activeOptionIds.has(v.lengthOptionId))
      .map(({ sizeOptionId, lengthOptionId, durationMin, hairPacks }) => ({ sizeOptionId, lengthOptionId, durationMin, hairPacks })),
  });

  return cats
    .map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      description: c.description,
      photoUrl: c.photoUrl,
      services: svcs.filter((s) => s.categoryId === c.id).map(toService),
    }))
    .filter((c) => c.services.length > 0);
}

export async function findService(serviceId: string): Promise<Service | undefined> {
  const catalogue = await getCatalogue();
  return catalogue.flatMap((c) => c.services).find((s) => s.id === serviceId);
}
