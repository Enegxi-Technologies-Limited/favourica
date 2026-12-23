import { io } from "next/cache";
import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingSection, groupBookings } from "@/components/account/bookings";
import { LoadingState } from "@/components/ui/braid-loader";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/primitives";
import { requireClient } from "@/server/auth/client";
import { bookingsForEmail } from "@/server/bookings/queries";

export const metadata: Metadata = { title: "Your bookings", robots: { index: false } };

async function Bookings() {
  const session = await requireClient("/account/bookings");
  await io(); // sorts bookings against the current time
  const all = await bookingsForEmail(session.email);
  const now = new Date();
  const { attention, upcoming, past } = groupBookings(all, now);

  if (!all.length)
    return (
      <Card className="text-center">
        <p className="font-display text-2xl">No bookings yet</p>
        <p className="mt-2 text-sm leading-relaxed text-muted">When you book with {session.email}, your appointments will show up here.</p>
        <ButtonLink href="/book" variant="secondary" className="mt-5">
          Choose a style
        </ButtonLink>
      </Card>
    );

  return (
    <>
      <BookingSection title="Needs your attention" bookings={attention} now={now} />
      <BookingSection title="Coming up" bookings={upcoming} now={now} empty="Nothing booked right now." />
      <BookingSection title={"Past & cancelled"} bookings={past} now={now} />
    </>
  );
}

export default function AccountBookingsPage() {
  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-4xl leading-tight sm:text-5xl">Your bookings</h1>
        <ButtonLink href="/book">Book an appointment</ButtonLink>
      </header>
      <Suspense fallback={<LoadingState title="Getting your bookings" className="min-h-[40vh]" />}>
        <Bookings />
      </Suspense>
    </>
  );
}
