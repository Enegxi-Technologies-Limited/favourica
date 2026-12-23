"use client";

import { ErrorScreen } from "@/components/ui/error-screen";

export default function ErrorPage({ error }: { error: unknown }) {
  return <ErrorScreen error={error} />;
}
