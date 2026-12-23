import type { Metadata } from "next";
import { pageMetadata } from "@/config/seo";
import { Suspense } from "react";
import { BookingFlow } from "@/components/booking/booking-flow";
import { LoadingState } from "@/components/ui/braid-loader";
import { Container } from "@/components/ui/primitives";
import { clientSession } from "@/server/auth/client";
import { clientByEmail } from "@/server/bookings/queries";
import { getCatalogue } from "@/server/catalogue";
import { getBusiness } from "@/server/settings";

export const metadata: Metadata = pageMetadata({
  title: "Book braids online in Derby & Burton",
  description: "Build your braids, see the exact price and book your appointment in a couple of minutes, at the studio or in your home in Derby & Burton.",
  path: "/book",
});

async function BookingLoader({ searchParams }: { searchParams: PageProps<"/book">["searchParams"] }) {
  const [params, catalogue, { settings, policies }, session] = await Promise.all([searchParams, getCatalogue(), getBusiness(), clientSession()]);
  const client = session ? ((await clientByEmail(session.email)) ?? { name: "", email: session.email, phone: null, instagram: null, smsOptIn: true }) : undefined;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const initialService = first(params.service);
  const initialPostcode = first(params.postcode)?.trim().toUpperCase().slice(0, 10) || undefined;

  return (
    <BookingFlow
      // Next keeps recently visited pages alive and shows them again as they were. Arriving with a
      // different style (or postcode) is a new booking, so it gets a fresh flow; plain "Book now"
      // keeps the same key and picks up where the visitor left off.
      key={`${initialService ?? ""}|${initialPostcode ?? ""}`}
      catalogue={catalogue}
      depositPolicy={{ depositPence: settings.depositPence, travelFeeInDeposit: settings.travelFeeInDeposit }}
      policies={policies.map(({ title, body }) => ({ title, body }))}
      serviceArea={settings.serviceArea}
      initialService={initialService}
      initialPostcode={initialPostcode}
      client={client}
      source={first(params.utm_source) ?? first(params.ref)}
    />
  );
}

export default function BookPage(props: PageProps<"/book">) {
  return (
    <Suspense
      fallback={
        <Container>
          <LoadingState title="Getting your booking ready" detail="Styles, prices and free times, coming right up." className="min-h-[60vh]" />
        </Container>
      }
    >
      <BookingLoader searchParams={props.searchParams} />
    </Suspense>
  );
}
