import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { site } from "@/config/site";
import { MotionProvider } from "@/components/motion";
import { NumberWheelGuard } from "@/components/ui/number-wheel-guard";
import { Toaster } from "@/components/ui/toast";
import "./globals.css";

// Self-hosted from Fontshare (free for commercial use under the ITF Free Font License).
const ranade = localFont({ variable: "--font-ranade", src: "./fonts/Ranade-Variable.woff2", weight: "100 700" });
// Headings. From Google Fonts (SIL Open Font License, see fonts/YoungSerif-OFL.txt).
const youngSerif = localFont({ variable: "--font-young-serif", src: "./fonts/YoungSerif-Regular.woff2", weight: "400" });
// The Favourica wordmark only.
const melodrama = localFont({ variable: "--font-melodrama", src: "./fonts/Melodrama-Variable.woff2", weight: "300 700" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} | Braids in Derby & Burton`, template: `%s | ${site.name}` },
  description: site.description,
  openGraph: { siteName: site.name, locale: "en_GB", type: "website" },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={`${ranade.variable} ${youngSerif.variable} ${melodrama.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <MotionProvider>{children}</MotionProvider>
        <Toaster />
        <NumberWheelGuard />
      </body>
    </html>
  );
}
