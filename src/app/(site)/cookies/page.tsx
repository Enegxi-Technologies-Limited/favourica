import type { Metadata } from "next";
import { pageMetadata } from "@/config/seo";
import Link from "next/link";
import { LegalPage, LegalTable, type LegalSection } from "@/components/site/legal";
import { getBusiness } from "@/server/settings";

export const metadata: Metadata = pageMetadata({
  title: "Cookie policy",
  description: "The cookies used on the Favourica Hair & Beauty website. No advertising or tracking cookies.",
  path: "/cookies",
});

export default async function CookiesPage() {
  const { settings: s } = await getBusiness();

  const sections: LegalSection[] = [
    {
      id: "summary",
      title: "The short version",
      body: (
        <p>
          <strong>We don&apos;t use advertising, analytics or tracking cookies</strong>, and we don&apos;t follow you around the web. Browsing and booking on this
          website doesn&apos;t place any cookies on your device. If you sign in to see your bookings, one cookie keeps you signed in. Everything we use is strictly
          necessary, which is why you won&apos;t see a cookie banner here.
        </p>
      ),
    },
    {
      id: "what-are-cookies",
      title: "What cookies are",
      body: (
        <p>
          Cookies are small text files a website stores on your device. Some are essential for a site to work, for example to keep you signed in. Others are used to
          measure visits or show adverts. Under UK law (the Privacy and Electronic Communications Regulations), a website must ask your permission before using cookies
          that aren&apos;t strictly necessary.
        </p>
      ),
    },
    {
      id: "cookies-we-use",
      title: "Cookies we use",
      body: (
        <>
          <LegalTable
            head={["Cookie", "Purpose", "Type", "Lasts"]}
            rows={[
              [
                <code key="c">fav_client</code>,
                "Keeps you signed in to your bookings after you enter the code we email you. It is only set if you sign in, and signing out removes it.",
                "Strictly necessary",
                "30 days",
              ],
              [
                "Booking in progress (your browser's session storage)",
                "Remembers the choices and details you've entered while you book, so reloading the page doesn't lose them. It stays on your device and is never sent to us until you book.",
                "Strictly necessary",
                "Until you close the tab, or 6 hours",
              ],
              [
                <code key="a">fav_admin</code>,
                "Keeps the business owner signed in to the private admin area. It is only set when the owner signs in, never for clients.",
                "Strictly necessary",
                "12 hours",
              ],
            ]}
          />
          <p>
            Strictly necessary cookies don&apos;t need your consent, because the service you&apos;ve asked for can&apos;t work without them.
          </p>
        </>
      ),
    },
    {
      id: "third-parties",
      title: "Other websites",
      body: (
        <ul>
          <li>
            <strong>Paying online:</strong> when you pay, you go to Stripe&apos;s secure checkout page. Stripe uses its own cookies there, for example to prevent
            fraud. See <a href="https://stripe.com/cookies-policy/legal">Stripe&apos;s cookie policy</a>.
          </li>
          <li>
            <strong>Social media and WhatsApp:</strong> if you follow a link to Instagram, TikTok, WhatsApp or another site, that site may set its own cookies under its own
            policy. We don&apos;t embed their content or trackers on our pages.
          </li>
        </ul>
      ),
    },
    {
      id: "changes",
      title: "If this changes",
      body: (
        <p>
          If we ever add cookies that aren&apos;t strictly necessary, such as visitor analytics, we will update this page and ask for your permission before setting them.
        </p>
      ),
    },
    {
      id: "control",
      title: "Controlling cookies",
      body: (
        <p>
          You can block or delete cookies in your browser settings at any time. Blocking cookies won&apos;t affect booking on this website. Find out more at{" "}
          <a href="https://ico.org.uk/for-the-public/online/cookies/">ico.org.uk</a>.
        </p>
      ),
    },
    {
      id: "contact",
      title: "Questions",
      body: (
        <p>
          Email us at <a href={`mailto:${s.contactEmail}`}>{s.contactEmail}</a>. How we use personal information is explained in our{" "}
          <Link href="/privacy">privacy policy</Link>.
        </p>
      ),
    },
  ];

  return <LegalPage title="Cookie policy" intro="Which cookies this website uses (very few) and why." sections={sections} />;
}
