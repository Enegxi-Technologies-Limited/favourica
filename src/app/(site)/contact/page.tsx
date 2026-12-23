import type { Metadata } from "next";
import { pageMetadata } from "@/config/seo";
import { socialLinks } from "@/components/site/social";
import { ArrowLink } from "@/components/ui/button";
import { Container, PageHeader } from "@/components/ui/primitives";
import { getBusiness } from "@/server/settings";

export const metadata: Metadata = pageMetadata({
  title: "Contact a braider in Derby & Burton",
  description: "Message Favourica Hair & Beauty on WhatsApp, Instagram, TikTok or email. Braids, cornrows and locs in Derby & Burton upon Trent.",
  path: "/contact",
});

/** "@favourica" from a profile URL such as instagram.com/favourica or tiktok.com/@favourica. */
function handleFrom(href: string) {
  if (!URL.canParse(href)) return "Open";
  const segment = new URL(href).pathname.split("/").filter(Boolean).pop();
  return segment ? `@${segment.replace(/^@/, "")}` : "Open";
}

/** The intro follows the channels actually configured, so it never points at one that isn't there. */
function introFor(labels: string[]) {
  if (labels.includes("WhatsApp")) return "WhatsApp is the quickest way to reach us.";
  const channels = new Intl.ListFormat("en-GB", { type: "disjunction" }).format([...labels, "email"]);
  return `Message us on ${channels}. We usually reply the same day.`;
}

export default async function ContactPage() {
  const { settings } = await getBusiness();
  const social = socialLinks(settings);
  const channels = [
    ...social.map((link) => ({ ...link, detail: link.label === "WhatsApp" ? "Send a message" : handleFrom(link.href), external: true })),
    { label: "Email", href: `mailto:${settings.contactEmail}`, detail: settings.contactEmail, external: false },
  ];

  return (
    <>
      <PageHeader title="Contact" intro={<p>{introFor(social.map((link) => link.label))}</p>} />
      <Container className="grid gap-14 py-12 sm:py-16 lg:grid-cols-[1.3fr_1fr] lg:gap-20">
        <section className="min-w-0">
          <h2 className="sr-only">Message us</h2>
          <ul className="border-t border-line">
            {channels.map((link) => (
              <li key={link.label} className="border-b border-line">
                <a
                  href={link.href}
                  {...(link.external && { target: "_blank", rel: "noopener noreferrer" })}
                  className="group flex items-baseline justify-between gap-4 py-5"
                >
                  <span className="font-display text-2xl transition-colors group-hover:text-coral-dark sm:text-3xl">{link.label}</span>
                  <span className="truncate text-sm text-muted">
                    {link.detail} <span aria-hidden>↗</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-card bg-sand p-6 sm:p-8">
          <h2 className="text-2xl">Where we are</h2>
          <p className="mt-3 leading-relaxed text-muted">
            A private home studio in {settings.serviceArea}. We keep the address off the website and send it with your confirmation email.
          </p>
          <ArrowLink href="/book" className="mt-4">
            Book an appointment
          </ArrowLink>
        </section>
      </Container>
    </>
  );
}
