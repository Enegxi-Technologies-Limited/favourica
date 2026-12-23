import "server-only";
import { asc, desc, eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { db, schema } from "../db";
import { deleteImage, storeImage } from "../media";
import { REVIEWS_TAG } from "./index";

const { reviews, services } = schema;

export type ReviewRecord = typeof reviews.$inferSelect;
export type ReviewInput = Pick<typeof reviews.$inferInsert, "clientName" | "rating" | "body" | "serviceId" | "source" | "reviewedOn" | "published">;

export const listReviewsForAdmin = () =>
  db
    .select({ review: reviews, styleName: services.name })
    .from(reviews)
    .leftJoin(services, eq(services.id, reviews.serviceId))
    .orderBy(desc(reviews.reviewedOn), desc(reviews.createdAt));

export async function getReviewForAdmin(id: string): Promise<ReviewRecord | undefined> {
  const [row] = await db.select().from(reviews).where(eq(reviews.id, id));
  return row;
}

/** Styles to tag a review with, hidden ones included. */
export const styleChoices = () => db.select({ id: services.id, name: services.name }).from(services).orderBy(asc(services.name));

export async function createReview(input: ReviewInput): Promise<string> {
  const [row] = await db.insert(reviews).values(input).returning({ id: reviews.id });
  updateTag(REVIEWS_TAG);
  return row.id;
}

export async function updateReview(id: string, input: ReviewInput) {
  await db.update(reviews).set(input).where(eq(reviews.id, id));
  updateTag(REVIEWS_TAG);
}

export async function deleteReview(id: string) {
  await db.transaction(async (tx) => {
    const [row] = await tx.delete(reviews).where(eq(reviews.id, id)).returning({ photoUrl: reviews.photoUrl });
    await deleteImage(tx, row?.photoUrl ?? null);
  });
  updateTag(REVIEWS_TAG);
}

/** Replaces (or, with null, removes) a review's photo; the previous image is deleted with it. */
export async function setReviewPhoto(id: string, file: File | null) {
  await db.transaction(async (tx) => {
    const [current] = await tx.select({ photoUrl: reviews.photoUrl }).from(reviews).where(eq(reviews.id, id)).for("update");
    if (!current) throw new Error("Review not found");
    const photoUrl = file ? await storeImage(tx, file) : null;
    await tx.update(reviews).set({ photoUrl }).where(eq(reviews.id, id));
    await deleteImage(tx, current.photoUrl);
  });
  updateTag(REVIEWS_TAG);
}
