"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { REVIEW_SOURCES } from "@/domain/reviews";
import { adminAction, fields } from "@/server/auth/admin-action";
import { imageFile } from "@/server/media";
import { createReview, deleteReview, setReviewPhoto, updateReview } from "@/server/reviews/admin";

const review = z.object({
  clientName: z.string().trim().min(1, "Add the client's name").max(80),
  rating: z.coerce.number().int().min(1).max(5),
  body: z.string().trim().min(1, "Add what they said").max(2000),
  serviceId: z.union([fields.id, z.literal("").transform(() => null)]),
  source: z.union([z.enum(REVIEW_SOURCES), z.literal("").transform(() => null)]),
  reviewedOn: z.iso.date(),
  published: fields.checkbox,
});

export const addReview = adminAction(review, async (input) => {
  const id = await createReview(input);
  redirect(`/admin/reviews/${id}?added=1`);
});

export const saveReview = adminAction(review.extend({ id: fields.id }), async ({ id, ...input }) => updateReview(id, input));

export const removeReview = adminAction(z.object({ id: fields.id }), async ({ id }) => {
  await deleteReview(id);
  redirect("/admin/reviews");
});

export const uploadReviewPhoto = adminAction(z.object({ id: fields.id, photo: imageFile }), async ({ id, photo }) => {
  await setReviewPhoto(id, photo);
  return "Photo updated";
});

export const removeReviewPhoto = adminAction(z.object({ id: fields.id }), async ({ id }) => {
  await setReviewPhoto(id, null);
  return "Photo removed";
});
