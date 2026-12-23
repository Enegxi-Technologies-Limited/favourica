import type { ReactNode } from "react";

/** Questions that open in place, one at a time if the visitor likes. */
export function Faq({ items }: { items: [question: string, answer: ReactNode][] }) {
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map(([question, answer]) => (
        <details key={question} className="group">
          <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold [&::-webkit-details-marker]:hidden">
            {question}
            <span aria-hidden className="text-xl leading-none text-coral-dark transition-transform group-open:rotate-45">
              +
            </span>
          </summary>
          <div className="max-w-2xl pb-5 leading-relaxed text-muted">{answer}</div>
        </details>
      ))}
    </div>
  );
}
