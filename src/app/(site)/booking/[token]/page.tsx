import { io } from "next/cache";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AddToCalendar } from "@/components/booking/add-to-calendar";
import { AutoRefresh } from "@/components/booking/auto-refresh";
import { BookingSkeleton } from "@/components/booking/booking-skeleton";
import { HairCard } from "@/components/booking/hair-card";
import { ManageBooking, PayNow } from "@/components/booking/manage-booking";
import { whatsappLink } from "@/components/site/social";
import { BraidLoader } from "@/components/ui/braid-loader";
import { ArrowLink, ButtonLink } from "@/components/ui/button";
import { Card, Container, Facts, Notice } from "@/components/ui/primitives";
import { canClientCancel, canReschedule, type BookingStatus } from "@/domain/booking";
import { formatPence } from "@/domain/money";
import { bookingFacts, bookingLinks, calendarLinks, prepChecklist } from "@/server/bookings/present";
import { getBookingByToken } from "@/server/bookings/queries";
import { getBusiness } from "@/server/settings";

export const metadata: Metadata = { title: "Your booking", robots: { index: false } };

const HEADLINES: Record<BookingStatus, { title: string; text: string }> = {
  confirmed: { title: "You're booked!", text: "We've emailed your confirmation. See you soon." },
  pending_payment: { title: "Almost there", text: "Pay your deposit, or the full price, to confirm your appointment." },
  awaiting_quote: { title: "Request received", text: "We'll confirm your price within 24 hours and send you a link to pay the deposit." },
  completed: { title: "Thank you!", text: "We hope you love your hair." },
  cancelled: { title: "Booking cancelled", text: "This booking has been cancelled." },
  no_show: { title: "Missed appointment", text: "This appointment was marked as missed." },
  expired: { title: "This hold has expired", text: "The time was released because the deposit wasn't paid. Please book again." },
};

async function BookingDetails({ params, searchParams }: PageProps<"/booking/[token]">) {
  const [{ token }, query] = await Promise.all([params, searchParams]);
  await io(); // compares against the current time
  const booking = await getBookingByToken(token);
  if (!booking) notFound();
  const { settings } = await getBusiness();
  const now = new Date();

  const justPaid = query.paid === "1" && booking.status === "pending_payment";
  const headline = HEADLINES[booking.status];
  const reschedule = canReschedule(booking, settings, now);
  const active = booking.status === "confirmed";

  return (
    <Container width="text" className="space-y-6 py-12 sm:py-16">
      <div className="text-center">
        <h1 className="text-4xl leading-tight sm:text-5xl">{headline.title}</h1>
        <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted">{justPaid ? "We're just confirming your payment. This page will update in a moment." : headline.text}</p>
        {justPaid && (
          <>
            <BraidLoader size="lg" className="mt-5" />
            <AutoRefresh />
          </>
        )}
      </div>

      {booking.status === "pending_payment" && !justPaid && (
        <div className="mx-auto max-w-md">
          <PayNow token={token} totalPence={booking.totalPence} depositPence={booking.depositPence} initialPayInFull={booking.payInFull} />
        </div>
      )}
      {booking.status === "completed" && (
        <div className="flex justify-center">
          <ButtonLink href={bookingLinks(booking).review}>Leave a review</ButtonLink>
        </div>
      )}
      {booking.status === "expired" && (
        <div className="flex justify-center">
          <ButtonLink href="/book">Book again</ButtonLink>
        </div>
      )}

      <Card>
        <Facts rows={bookingFacts(booking, settings)} />
      </Card>

      {(active || booking.status === "awaiting_quote" || booking.status === "pending_payment") && (
        <>
          <HairCard packs={booking.hairPacks} advice={booking.style.hairAdvice} />
          <Card>
            <h2 className="mb-3 text-2xl">Before your appointment</h2>
            <ul className="mb-4 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted marker:text-clay">
              {prepChecklist(booking).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            {active && !booking.payInFull && settings.bankDetails && <Notice>Balance by cash or bank transfer: {settings.bankDetails}</Notice>}
          </Card>
        </>
      )}

      {active && (
        <div className="flex flex-wrap justify-center gap-2">
          <AddToCalendar links={calendarLinks(booking, settings)} />
          {settings.whatsappNumber && (
            <ButtonLink href={whatsappLink(settings.whatsappNumber, `Hi! Booking ${booking.reference}`)} variant="secondary" target="_blank">
              Message on WhatsApp
            </ButtonLink>
          )}
        </div>
      )}

      {(active || booking.status === "awaiting_quote") && (
        <ManageBooking
          token={token}
          reschedule={{ allowed: reschedule.ok, reason: reschedule.ok || !active ? undefined : reschedule.message }}
          canCancel={canClientCancel(booking, now).ok}
          cancelNote={
            booking.payInFull && booking.confirmedAt
              ? `Cancelling forfeits your ${formatPence(booking.depositPence)} deposit. The other ${formatPence(booking.totalPence - booking.depositPence)} you paid goes back to your card.`
              : "Cancelling forfeits your deposit."
          }
        />
      )}

      <p className="pt-2 text-center">
        <ArrowLink href="/account">See all your bookings</ArrowLink>
      </p>
    </Container>
  );
}

export default function BookingPage(props: PageProps<"/booking/[token]">) {
  return (
    <Suspense fallback={<BookingSkeleton />}>
      <BookingDetails {...props} />
    </Suspense>
  );
}
