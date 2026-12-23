import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { JsonLd } from "@/components/site/json-ld";
import { businessEntity, websiteEntity } from "@/server/seo/structured-data";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      {/* Who we are, where, when and what we offer, on every public page, for search engines and AI assistants. */}
      <JsonLd data={[await businessEntity(), websiteEntity()]} />
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </>
  );
}
