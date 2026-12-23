import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { AddToCalendar, type CalendarLinks } from "@/components/booking/add-to-calendar";
import { BookingSection, DateTile, groupBookings, manageHref } from "@/components/account/bookings";
import { whatsappLink } from "@/components/site/social";
import { LoadingState } from "@/components/ui/braid-loader";
import { ArrowLink, ButtonLink } from "@/components/ui/button";
import { Card, Facts } from "@/components/ui/primitives";
import { formatPhone } from "@/domain/contact";
import { formatPence } from "@/domain/money";
import { dueOnTheDayPence } from "@/domain/pricing";
import { formatTime, formatUk, relativeDay } from "@/domain/time";
import { requireClient } from "@/server/auth/client";
import { calendarLinks } from "@/server/bookings/present";
import { bookingsForEmail, clientByEmail, type ClientBooking } from "@/server/bookings/queries";
import { getBusiness } from "@/server/settings";

async function Overview() {
  const session = await requireClient("/account");
  await io(); // compares bookings with the current time
  const [client, all, { settings }] = await Promise.all([clientByEmail(session.email), bookingsForEmail(session.email), getBusiness()]);
  const now = new Date();
  const { attention, upcoming } = groupBookings(all, now);
  const next = upcoming[0];

  // Styles they've had done before, newest first, once each: one tap to book the same again.
  const again = [...all]
    .reverse()
    .filter((b) => b.serviceSlug && b.startAt <= now && (b.status === "completed" || b.status === "confirmed"))
    .filter((b, i, list) => list.findIndex((o) => o.serviceSlug === b.serviceSlug) === i)
    .slice(0, 4);

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div>
          <h1 className="text-4xl leading-tight sm:text-5xl">{client ? `Hi, ${client.name.split(" ")[0]}` : "Welcome"}</h1>
          <p className="mt-2 text-sm text-muted">
            Signed in as <span className="font-medium text-ink">{session.email}</span>
          </p>
        </div>
        <ButtonLink href="/book">Book an appointment</ButtonLink>
      </header>

      <BookingSection title="Needs your attention" bookings={attention} now={now} />

      {next ? (
        <NextAppointment booking={next} now={now} studioAddress={settings.studioAddress} calendar={calendarLinks(next, settings)} whatsapp={settings.whatsappNumber} more={upcoming.length - 1} />
      ) : (
        <Card className="text-center">
          <p className="font-display text-2xl">Nothing booked right now</p>
          <p className="mt-2 text-sm leading-relaxed text-muted">Choose a style, see the exact price and pick a time that suits you.</p>
          <ButtonLink href="/book" variant="secondary" className="mt-5">
            Choose a style
          </ButtonLink>
        </Card>
      )}

      {again.length > 0 && (
        <section aria-labelledby="again-heading" className="space-y-3">
          <h2 id="again-heading" className="font-sans text-eyebrow text-muted">
            Book again
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {again.map((b) => (
              <li key={b.serviceSlug}>
                <Link
                  href={`/book?service=${b.serviceSlug}`}
                  className="flex min-h-16 items-center justify-between gap-3 rounded-card border border-line bg-white px-4 py-3 transition hover:border-ink/40"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{b.style.summary.split(" · ")[0]}</span>
                    <span className="block text-xs text-muted">Last time {formatUk(b.startAt, "d MMM yyyy")}</span>
                  </span>
                  <span aria-hidden className="text-coral-dark">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Card>
        <div className="mb-1 flex items-baseline justify-between gap-4">
          <h2 className="font-sans text-eyebrow text-muted">Your details</h2>
          <Link href="/account/profile" className="text-sm font-semibold underline decoration-ink/25 underline-offset-[6px] hover:decoration-current">
            Edit
          </Link>
        </div>
        {client ? (
          <Facts
            rows={[
              ["Name", client.name],
              ["Mobile", formatPhone(client.phone)],
              ["Instagram", client.instagram ? `@${client.instagram}` : "Not added"],
              ["Text reminders", client.smsOptIn ? "On" : "Off"],
            ]}
          />
        ) : (
          <p className="py-2 text-sm text-muted">Add your name and mobile once, and they&apos;ll be filled in every time you book.</p>
        )}
      </Card>
    </>
  );
}

/** The appointment that matters most right now, with everything needed for the day. */
function NextAppointment({
  booking: b,
  now,
  studioAddress,
  calendar,
  whatsapp,
  more,
}: {
  booking: ClientBooking;
  now: Date;
  studioAddress: string;
  calendar: CalendarLinks;
  whatsapp: string | null;
  more: number;
}) {
  const manage = manageHref(b);
  const dueOnTheDay = dueOnTheDayPence(b, b.payInFull);
  return (
    <section aria-labelledby="next-heading" className="space-y-3">
      <h2 id="next-heading" className="font-sans text-eyebrow text-muted">
        Your next appointment · {relativeDay(b.startAt, now)}
      </h2>
      <Card className="space-y-5">
        <div className="flex gap-4 sm:gap-5">
          <DateTile date={b.startAt} large />
          <div className="min-w-0">
            <p className="font-display text-2xl leading-tight sm:text-3xl">{formatUk(b.startAt, "EEEE d MMMM")}</p>
            <p className="mt-1 font-medium">
              {formatTime(b.startAt)} – {formatTime(b.endAt)}
            </p>
            <p className="mt-1 text-sm text-muted">{b.style.summary}</p>
          </div>
        </div>
        <Facts
          rows={[
            ["Where", b.locationType === "home" ? `At your home, ${b.address ?? b.postcode ?? ""}` : studioAddress],
            ...(b.hairPacks > 0 ? ([["Bring", `${b.hairPacks} pack${b.hairPacks > 1 ? "s" : ""} of braiding hair`]] as [string, string][]) : []),
            ["To pay on the day", dueOnTheDay > 0 ? formatPence(dueOnTheDay) : "Nothing, paid in full"],
            ["Reference", b.reference],
          ]}
        />
        <div className="flex flex-wrap gap-2">
          <ButtonLink href={manage}>Manage booking</ButtonLink>
          {b.status === "confirmed" && <AddToCalendar links={calendar} />}
          {whatsapp && (
            <ButtonLink href={whatsappLink(whatsapp, `Hi! Booking ${b.reference}`)} variant="secondary" target="_blank">
              Message us
            </ButtonLink>
          )}
        </div>
      </Card>
      {more > 0 && (
        <p>
          <ArrowLink href="/account/bookings">
            {more} more coming up · See all your bookings
          </ArrowLink>
        </p>
      )}
    </section>
  );
}

export default function AccountOverviewPage() {
  return (
    <Suspense fallback={<LoadingState title="Getting your account" className="min-h-[50vh]" />}>
      <Overview />
    </Suspense>
  );
}
