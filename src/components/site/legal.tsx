import Link from "next/link";
import type { ReactNode } from "react";
import { Container, PageHeader } from "../ui/primitives";

/** When the legal pages last changed. Update it whenever their wording changes. */
export const LEGAL_UPDATED = "22 December 2026";

export const LEGAL_PAGES = [
  { href: "/terms", label: "Terms & conditions" },
  { href: "/privacy", label: "Privacy policy" },
  { href: "/cookies", label: "Cookie policy" },
] as const;

export interface LegalSection {
  id: string;
  title: string;
  body: ReactNode;
}

/** A legal page: title, contents list, numbered sections and links to the other legal pages. */
export function LegalPage({ title, intro, sections }: { title: string; intro: ReactNode; sections: LegalSection[] }) {
  return (
    <>
      <PageHeader eyebrow="Legal" title={title} intro={<p>{intro}</p>} />
      <Container className="grid gap-10 py-10 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16 lg:py-14">
        <nav aria-label="Contents" className="lg:sticky lg:top-24 lg:self-start">
          <p className="text-sm text-muted">Last updated {LEGAL_UPDATED}</p>
          <ol className="mt-4 space-y-1 border-l border-line text-sm">
            {sections.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="-ml-px block border-l border-transparent py-1 pl-4 text-muted transition hover:border-ink hover:text-ink">
                  {i + 1}. {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="max-w-prose min-w-0">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="scroll-mt-24 border-b border-line py-8 first:pt-0 last:border-0">
              <h2 className="text-2xl leading-snug">
                <span className="mr-2 text-muted">{i + 1}.</span>
                {s.title}
              </h2>
              <div className="legal-body mt-4 space-y-4 leading-relaxed text-ink/85">{s.body}</div>
            </section>
          ))}

          <aside className="mt-6 rounded-card border border-line bg-white p-5 text-sm">
            <p className="font-semibold">Also read</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {[...LEGAL_PAGES, { href: "/policies", label: "Booking policies & FAQ" }]
                .filter((p) => p.label !== title)
                .map((p) => (
                  <li key={p.href}>
                    <Link href={p.href} className="inline-flex h-10 items-center rounded-full border border-line px-4 font-medium transition hover:border-ink">
                      {p.label}
                    </Link>
                  </li>
                ))}
            </ul>
          </aside>
        </div>
      </Container>
    </>
  );
}

/** A simple two-column table for "what / why" style lists. */
export function LegalTable({ head, rows }: { head: [string, string, ...string[]]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-white">
      <table className="w-full min-w-[32rem] text-left text-sm">
        <thead className="border-b border-line bg-paper/60">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="px-4 py-3 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line align-top">
          {rows.map((cells, r) => (
            <tr key={r}>
              {cells.map((c, i) => (
                <td key={i} className="px-4 py-3">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
