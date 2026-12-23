import { notFound } from "next/navigation";
import { z } from "zod";
import { AdminForm } from "@/components/admin/admin-form";
import { PhotoField } from "@/components/admin/photo-field";
import { ReviewFields } from "@/components/admin/review-fields";
import { PageHeader, Panel } from "@/components/admin/ui";
import { Notice } from "@/components/ui/primitives";
import { ACCEPTED_IMAGE_TYPES, MAX_UPLOAD_BYTES } from "@/server/media";
import { getReviewForAdmin, styleChoices } from "@/server/reviews/admin";
import { removeReview, removeReviewPhoto, saveReview, uploadReviewPhoto } from "../actions";

export const metadata = { title: "Review" };

export default async function ReviewAdminPage({ params, searchParams }: PageProps<"/admin/reviews/[id]">) {
  const id = z.uuid().safeParse((await params).id);
  const review = id.success ? await getReviewForAdmin(id.data) : undefined;
  if (!review) notFound();
  const [styles, { added }] = await Promise.all([styleChoices(), searchParams]);

  return (
    <>
      <PageHeader back={{ href: "/admin/reviews", label: "Reviews" }} title={review.clientName} description={review.published ? "Showing on the website" : "Hidden from the website"} />
      {added && (
        <div className="mb-6">
          <Notice tone="success">Review added. You can add a photo of the finished style below.</Notice>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <Panel title="Review">
            <AdminForm action={saveReview} submitLabel="Save review">
              <input type="hidden" name="id" value={review.id} />
              <ReviewFields styles={styles} defaults={review} />
            </AdminForm>
          </Panel>
          <Panel title="Photo" description="Optional. A photo of the finished style makes the review stand out.">
            <PhotoField
              id={review.id}
              photoUrl={review.photoUrl}
              accept={ACCEPTED_IMAGE_TYPES}
              maxMb={MAX_UPLOAD_BYTES / 1024 / 1024}
              fallback={<span className="absolute inset-0 grid place-items-center text-sm text-muted">No photo</span>}
              upload={uploadReviewPhoto}
              remove={removeReviewPhoto}
            />
          </Panel>
        </div>

        <Panel title="Delete review" tone="danger" description="It comes off the website straight away.">
          <AdminForm action={removeReview} submitLabel="Delete review" variant="danger" confirm="Delete this review for good?">
            <input type="hidden" name="id" value={review.id} />
          </AdminForm>
        </Panel>
      </div>
    </>
  );
}
