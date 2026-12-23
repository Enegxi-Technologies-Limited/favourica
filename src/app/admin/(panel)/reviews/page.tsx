import { io } from "next/cache";
import Image from "next/image";
import Link from "next/link";
import { AdminForm } from "@/components/admin/admin-form";
import { ReviewFields } from "@/components/admin/review-fields";
import { EmptyState, PageHeader, Panel } from "@/components/admin/ui";
import { Badge, Notice } from "@/components/ui/primitives";
import { Stars } from "@/components/ui/stars";
import { ratingSummary } from "@/domain/reviews";
import { formatDateKey, toDateKey } from "@/domain/time";
import { listReviewsForAdmin, styleChoices } from "@/server/reviews/admin";
import { addReview } from "./actions";

export const metadata = { title: "Reviews" };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function ReviewsAdminPage({ searchParams }: PageProps<"/admin/reviews">) {
  const params = await searchParams;
  await io(); // today's date is the default for a new review
  const [rows, styles] = await Promise.all([listReviewsForAdmin(), styleChoices()]);
  const published = rows.filter((r) => r.review.published);
  const summary = ratingSummary(published.map((r) => r.review.rating));
  const waiting = rows.filter((r) => !r.review.published && r.review.bookingId).length;

  return (
    <>
      <PageHeader
        title="Reviews"
        description={
          summary
            ? `${summary.average} average from ${summary.count} on the website${rows.length > published.length ? ` · ${rows.length - published.length} hidden` : ""}`
            : "Reviews you add here show on the homepage."
        }
      />
      {waiting > 0 && (
        <div className="mb-6">
          <Notice>
            {waiting} {waiting === 1 ? "client has" : "clients have"} left a review from their booking link. Open it and tick &ldquo;Show on the website&rdquo; to publish it.
          </Notice>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <Panel title="All reviews" flush>
          {rows.length ? (
            <ul className="divide-y divide-line">
              {rows.map(({ review: r, styleName }) => (
                <li key={r.id}>
                  <Link href={`/admin/reviews/${r.id}`} className="group flex gap-4 px-5 py-4 transition hover:bg-paper">
                    {r.photoUrl && (
                      <Image src={r.photoUrl} alt="" width={56} height={70} className="h-[70px] w-14 shrink-0 rounded-lg object-cover" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <Stars rating={r.rating} className="size-3.5" />
                        <span className="font-semibold">{r.clientName}</span>
                        {!r.published && <Badge tone="amber">{r.bookingId ? "New, not shown yet" : "Hidden"}</Badge>}
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm text-muted">{r.body}</p>
                      <p className="mt-1 text-xs text-muted">
                        {[styleName, r.source, formatDateKey(r.reviewedOn, "d MMM yyyy")].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <span aria-hidden className="self-center text-muted transition-transform group-hover:translate-x-0.5">
                      ›
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState>No reviews yet. Add the kind words clients have sent you on Instagram, TikTok or in person.</EmptyState>
          )}
        </Panel>

        <aside className="order-first lg:sticky lg:top-10 lg:order-none">
          <Panel title="Add a review" description="Copy one in from a message, comment or Google.">
            <AdminForm action={addReview} submitLabel="Add review">
              <ReviewFields
                styles={styles}
                defaults={{ clientName: first(params.name), serviceId: first(params.service), reviewedOn: toDateKey(new Date()) }}
              />
            </AdminForm>
          </Panel>
        </aside>
      </div>
    </>
  );
}
