import type { Metadata } from "next";
import { pageMetadata } from "@/config/seo";
import { Container, PageHeader } from "@/components/ui/primitives";
import { JsonLd } from "@/components/site/json-ld";
import { faqPage } from "@/server/seo/structured-data";
import { getBusiness } from "@/server/settings";

export const metadata: Metadata = pageMetadata({
  title: "Booking policies & FAQ",
  description: "Deposits, rescheduling, lateness, hair preparation and home appointments: how booking braids with Favourica in Derby & Burton works.",
  path: "/policies",
});

export default async function PoliciesPage() {
  const { policies } = await getBusiness();
  return (
    <>
      <JsonLd data={faqPage(policies.map((p) => ({ question: p.title, answer: p.body })))} />
      <PageHeader eyebrow="Good to know" title="Policies & FAQ" intro={<p>The short version of how things work. Worth a read before your appointment.</p>} />
      <Container className="py-6 sm:py-10">
        {policies.map((p) => (
          <section key={p.id} id={p.slug} className="grid scroll-mt-24 gap-2 border-b border-line py-7 last:border-0 sm:grid-cols-[18rem_1fr] sm:gap-10">
            <h2 className="text-2xl leading-snug">{p.title}</h2>
            <p className="max-w-prose leading-relaxed text-muted">{p.body}</p>
          </section>
        ))}
      </Container>
    </>
  );
}
