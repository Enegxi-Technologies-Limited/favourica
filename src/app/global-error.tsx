"use client";

import { ErrorScreen } from "@/components/ui/error-screen";
import "./globals.css";

/** Last resort: replaces the whole document when the root layout itself fails. */
export default function GlobalError({ error }: { error: unknown }) {
  return (
    <html lang="en-GB">
      <body>
        <title>Something went wrong</title>
        <ErrorScreen error={error} />
      </body>
    </html>
  );
}
