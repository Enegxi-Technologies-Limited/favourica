import type { Metadata } from "next";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ReviewForm } from "@/components/booking/review-form";
import { LoadingState } from "@/components/ui/braid-loader";
import { ButtonLink } from "@/components/ui/button";
import { Card, Container, Notice } from "@/components/ui/primitives";
import { Stars } from "@/components/ui/stars";
import { formatUk } from "@/domain/time";
import { getBookingByToken } from "@/server/bookings/queries";
import { reviewForBooking } from "@/server/reviews/client";
import { reviewAction } from "../actions";

export const metadata: Metadata = { title: "Leave a review", robots: { index: false } };

async function Review({ params }: PageProps<"/booking/[token]/review">) {
  const { token } = await params;
  await io(); // a live view of the booking
  const booking = await getBookingByToken(token);
  if (!booking) notFound();
  const existing = booking.status === "completed" ? await reviewForBooking(booking.id) : undefined;
  const firstName = booking.client.name.split(" ")[0];

  return (
    <Container width="text" className="space-y-6 py-12 sm:py-16">
      <div className="text-center">
        <h1 className="text-4xl leading-tight sm:text-5xl">{existing ? "Thank you!" : `How did we do, ${firstName}?`}</h1>
        <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted">
          {booking.style.summary.split(" · ")[0]}
          {booking.completedAt && ` · ${formatUk(booking.completedAt, "d MMMM")}`}
        </p>
      </div>

      {booking.status !== "completed" ? (
        <Notice>You can leave a review once your appointment is done.</Notice>
      ) : existing ? (
        <Card className="text-center">
          <Stars rating={existing.rating} className="size-6" />
          <p className="mt-4 leading-relaxed whitespace-pre-line">{existing.body}</p>
        </Card>
      ) : (
        <Card className="p-6 sm:p-8">
          <ReviewForm action={reviewAction.bind(null, token)} />
        </Card>
      )}

      <div className="flex justify-center">
        <ButtonLink href="/book" variant="secondary">
          Book your next appointment
        </ButtonLink>
      </div>
    </Container>
  );
}

export default function ReviewPage(props: PageProps<"/booking/[token]/review">) {
  return (
    <Suspense fallback={<LoadingState title="Getting your review page" className="min-h-[50vh]" />}>
      <Review {...props} />
    </Suspense>
  );
}
