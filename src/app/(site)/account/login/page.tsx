import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadingState } from "@/components/ui/braid-loader";
import { Card, Container } from "@/components/ui/primitives";
import { clientSession } from "@/server/auth/client";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in to your bookings", robots: { index: false } };

async function SignIn({ searchParams }: PageProps<"/account/login">) {
  const [session, query] = await Promise.all([clientSession(), searchParams]);
  const next = typeof query.next === "string" ? query.next : undefined;
  if (session) redirect(next?.startsWith("/") && !next.startsWith("//") ? next : "/account");
  return <SignInForm next={next} />;
}

export default function SignInPage(props: PageProps<"/account/login">) {
  return (
    <Container width="narrow" className="flex min-h-[70vh] flex-col justify-center py-12 sm:py-16">
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-4xl leading-tight sm:text-5xl">Your bookings</h1>
        <p className="mt-3 mb-8 leading-relaxed text-muted">
          See your appointments, pay, reschedule or book again.
        </p>
        <Card>
          <Suspense fallback={<LoadingState title="One moment" className="py-6" />}>
            <SignIn {...props} />
          </Suspense>
        </Card>
      </div>
    </Container>
  );
}
