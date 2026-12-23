import Link from "next/link";
import { PageHeader, Panel } from "@/components/admin/ui";
import { Badge } from "@/components/ui/primitives";
import { listServicesForAdmin } from "@/server/catalogue/admin";

export const metadata = { title: "Services & prices" };

const PRICING_LABEL = { sized: "Size × length", count: "By count", from: "From price", custom: "Quote only" } as const;

export default async function ServicesAdminPage() {
  const categories = await listServicesForAdmin();
  return (
    <>
      <PageHeader title="Services & prices" description="Every price, duration and hair estimate on the site comes from here." />
      <div className="space-y-6">
        {categories.map((c) => (
          <Panel key={c.id} title={c.name} description={`${c.services.length} ${c.services.length === 1 ? "service" : "services"}`} flush>
            <ul className="divide-y divide-line">
              {c.services.map((s) => (
                <li key={s.id}>
                  <Link href={`/admin/services/${s.id}`} className="flex items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-paper">
                    <span className="font-medium">{s.name}</span>
                    <span className="flex shrink-0 items-center gap-2">
                      {!s.active && <Badge tone="amber">Hidden</Badge>}
                      <Badge tone="grey">{PRICING_LABEL[s.pricingType]}</Badge>
                      <span aria-hidden className="text-muted">→</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        ))}
      </div>
    </>
  );
}
