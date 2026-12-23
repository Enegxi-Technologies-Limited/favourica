/** The "What hair do I need?" card, shown in the flow and on the confirmation page. */
export function HairCard({ packs, advice }: { packs: number; advice: string | null }) {
  if (packs <= 0) return null;
  return (
    <div className="flex items-start gap-5 rounded-card border border-clay/40 bg-sand p-5">
      <p className="font-display text-6xl leading-none text-coral-dark tabular-nums" aria-hidden>
        {packs}
      </p>
      <div>
        <p className="text-eyebrow text-rose">What hair do I need?</p>
        <p className="mt-1.5 font-display text-2xl leading-tight">
          <span className="sr-only">{packs} </span>
          {packs > 1 ? "Packs" : "Pack"} of braiding hair
        </p>
        {advice && <p className="mt-2 text-sm leading-relaxed text-muted">{advice}</p>}
      </div>
    </div>
  );
}
