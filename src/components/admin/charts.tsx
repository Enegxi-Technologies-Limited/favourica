/**
 * Small dependency-free charts for the dashboard, rendered on the server.
 * One series each, thin rounded bars, hairline grid, and a tooltip on hover or keyboard focus.
 */

export interface Datum {
  label: string;
  value: number;
  /** Longer name for the tooltip, e.g. "Week of 7 Dec". */
  detail?: string;
  /** Drawn lighter, e.g. weeks that haven't happened yet. */
  muted?: boolean;
}

/** Rounds the axis up to 1, 2 or 5 × a power of ten so ticks land on clean numbers. */
export function niceScale(max: number, { targetTicks = 4, integer = false } = {}) {
  if (max <= 0) return { max: 1, ticks: [0, 1] };
  const rough = Math.max(max / targetTicks, integer ? 1 : 0);
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= rough)!;
  const top = Math.ceil(max / step) * step;
  return { max: top, ticks: Array.from({ length: top / step + 1 }, (_, i) => i * step) };
}

const GUTTER = "3rem";

export function ColumnChart({
  data,
  format,
  tickFormat = format,
  label,
  labelEvery = 1,
  height = "h-48",
  integer = false,
  legend,
}: {
  data: Datum[];
  format: (value: number) => string;
  /** Shorter format for the axis, e.g. "£1k". */
  tickFormat?: (value: number) => string;
  /** What the chart shows, for screen readers. */
  label: string;
  /** Print every nth x-axis label, when there are too many to fit. */
  labelEvery?: number;
  height?: string;
  /** Counts: keep axis ticks on whole numbers. */
  integer?: boolean;
  /** Names for the normal and muted bars, when both appear. */
  legend?: { normal: string; muted: string };
}) {
  const scale = niceScale(Math.max(...data.map((d) => d.value)), { integer });
  const pct = (value: number) => `${(value / scale.max) * 100}%`;

  return (
    <figure aria-label={label}>
      <div className={`relative ${height}`}>
        {scale.ticks.map((tick) => (
          <div key={tick} aria-hidden className="absolute right-0 left-0 flex items-center" style={{ bottom: pct(tick), transform: "translateY(50%)" }}>
            <span className="shrink-0 pr-2 text-right text-[11px] text-muted tabular-nums" style={{ width: GUTTER }}>
              {tickFormat(tick)}
            </span>
            <span className="h-px flex-1 bg-line" />
          </div>
        ))}

        <div className="absolute inset-y-0 right-0 flex items-end" style={{ left: GUTTER }}>
          {data.map((d) => (
            <div
              key={d.label}
              tabIndex={0}
              aria-label={`${d.detail ?? d.label}: ${format(d.value)}`}
              className="group relative flex h-full flex-1 items-end justify-center outline-none"
            >
              <div
                className={`w-3/5 max-w-6 rounded-t-[4px] transition-colors ${d.muted ? "bg-coral-dark/35 group-hover:bg-coral-dark/55 group-focus-visible:bg-coral-dark/55" : "bg-coral-dark group-hover:bg-coral-deep group-focus-visible:bg-coral-deep"}`}
                style={{ height: pct(d.value) }}
              />
              <div
                role="tooltip"
                className="pointer-events-none absolute z-10 mb-2 hidden -translate-x-1/2 rounded-md bg-ink px-2.5 py-1.5 text-center whitespace-nowrap text-paper shadow-lg group-hover:block group-focus-visible:block"
                style={{ bottom: pct(d.value), left: "50%" }}
              >
                <span className="block text-sm font-semibold tabular-nums">{format(d.value)}</span>
                <span className="block text-[11px] text-paper/70">{d.detail ?? d.label}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div aria-hidden className="mt-2 flex" style={{ paddingLeft: GUTTER }}>
        {data.map((d, i) => (
          // Zero-width columns let a label spill into its unlabelled neighbours instead of being cut off.
          <span key={d.label} className="flex w-0 flex-1 justify-center text-[11px] whitespace-nowrap text-muted">
            {i % labelEvery === labelEvery - 1 || i === data.length - 1 ? d.label : ""}
          </span>
        ))}
      </div>
      {legend && (
        <figcaption className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="size-2.5 rounded-sm bg-coral-dark" /> {legend.normal}
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="size-2.5 rounded-sm bg-coral-dark/35" /> {legend.muted}
          </span>
        </figcaption>
      )}
    </figure>
  );
}

/** Ranked list with a proportional bar under each name. */
export function BarList({ data, format = String }: { data: Datum[]; format?: (value: number) => string }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <ul className="space-y-4">
      {data.map((d) => (
        <li key={d.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate">{d.label}</span>
            <span className="shrink-0 font-semibold tabular-nums">{format(d.value)}</span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-sand">
            <div className="h-full rounded-full bg-coral-dark" style={{ width: `${(d.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

// Coral and amber pass the colour-blind separation check; amber is light on white,
// so every part is also named with its count and share in the legend.
const SPLIT_COLOURS = ["bg-coral-dark", "bg-[#c98a3a]"] as const;

/** One whole split into two parts: a thin bar plus a legend carrying the numbers. */
export function SplitBar({ parts }: { parts: [Datum, Datum] }) {
  const total = parts[0].value + parts[1].value;
  const share = (value: number) => (total ? Math.round((value / total) * 100) : 0);
  return (
    <div>
      <div role="img" aria-label={parts.map((p) => `${p.label} ${p.value} (${share(p.value)}%)`).join(", ")} className="flex h-2 gap-0.5">
        {parts.map((p, i) =>
          p.value > 0 ? <span key={p.label} className={`rounded-full ${SPLIT_COLOURS[i]}`} style={{ flexGrow: p.value }} /> : null,
        )}
      </div>
      <dl className="mt-4 space-y-2 text-sm">
        {parts.map((p, i) => (
          <div key={p.label} className="flex items-center gap-2">
            <span aria-hidden className={`size-2.5 rounded-sm ${SPLIT_COLOURS[i]}`} />
            <dt className="flex-1 text-muted">{p.label}</dt>
            <dd className="font-semibold tabular-nums">
              {p.value} <span className="font-normal text-muted">· {share(p.value)}%</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
