import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoadingState } from "@/components/ui/braid-loader";
import { Card } from "@/components/ui/primitives";
import { requireClient } from "@/server/auth/client";
import { clientByEmail } from "@/server/bookings/queries";
import { getBusiness } from "@/server/settings";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "Your details", robots: { index: false } };

async function Profile() {
  const session = await requireClient("/account/profile");
  const [client, { settings }] = await Promise.all([clientByEmail(session.email), getBusiness()]);

  return (
    <>
      <Card>
        <ProfileForm initial={{ name: client?.name ?? "", phone: client?.phone ?? null, instagram: client?.instagram ?? null, smsOptIn: client?.smsOptIn ?? true }} />
      </Card>

      <Card className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-sans text-eyebrow text-muted">Email</h2>
        <p>
          You sign in with <strong className="font-semibold">{session.email}</strong>, and it&apos;s where we send your confirmations. To use a different email, book
          with it and sign in with that one instead.
        </p>
      </Card>
    </>
  );
}

export default function AccountProfilePage() {
  return (
    <>
      <header>
        <h1 className="text-4xl leading-tight sm:text-5xl">Your details</h1>
        <p className="mt-2 text-muted">Filled in for you every time you book.</p>
      </header>
      <Suspense fallback={<LoadingState title="One moment" className="min-h-[40vh]" />}>
        <Profile />
      </Suspense>
    </>
  );
}
