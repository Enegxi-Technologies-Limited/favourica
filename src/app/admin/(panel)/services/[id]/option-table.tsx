import type { ReactNode } from "react";
import { AdminForm } from "@/components/admin/admin-form";
import { CountInput, MinutesInput, PoundsInput } from "@/components/admin/inputs";
import { Input } from "@/components/ui/form";
import { penceToPounds } from "@/domain/money";
import { createOption, saveOption, saveVariant } from "../actions";

// Rows are tables on a wide panel (one header, no repeated labels) and labelled cards when narrow.
// Container queries, not the viewport: the panel's width is what matters, sidebar or not.
const OPTION_COLS = "grid grid-cols-2 gap-3 @4xl:grid-cols-[minmax(9rem,1fr)_7.5rem_10rem_6.5rem_minmax(9rem,1.3fr)_6.5rem_5.5rem] @4xl:items-center";
const VARIANT_COLS = "grid grid-cols-2 gap-3 @2xl:grid-cols-[minmax(8rem,14rem)_11rem_8rem_minmax(6.5rem,1fr)_5.5rem] @2xl:items-center";

const wide = "col-span-2 @4xl:col-span-1";

/** A labelled cell: the label shows on narrow cards and is read out (only) in table form. */
function Cell({ label, className = "", table = "@4xl", children }: { label: string; className?: string; table?: "@4xl" | "@2xl"; children: ReactNode }) {
  return (
    <label className={`block space-y-1 ${className}`}>
      <span className={`block text-xs font-semibold text-muted ${table === "@4xl" ? "@4xl:sr-only" : "@2xl:sr-only"}`}>{label}</span>
      {children}
    </label>
  );
}

function OfferedToggle({ checked }: { checked: boolean }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" name="active" defaultChecked={checked} className="size-4 accent-coral-dark" /> Offered
    </label>
  );
}

function HeaderRow({ className, cells }: { className: string; cells: string[] }) {
  return (
    <div aria-hidden className={`hidden px-3 pb-1 text-xs font-semibold tracking-wide text-muted uppercase ${className}`}>
      {cells.map((c, i) => (
        <span key={i}>{c}</span>
      ))}
    </div>
  );
}

export interface OptionRow {
  id: string;
  label: string;
  pricePence: number;
  durationMin: number;
  hairPacks: number;
  description: string | null;
  active: boolean;
}

/** Every option of one kind (sizes, lengths, counts or extras), plus a row to add another. */
export function OptionTable({ serviceId, kind, options }: { serviceId: string; kind: string; options: OptionRow[] }) {
  return (
    <div className="@container">
      <HeaderRow className={`@4xl:grid ${OPTION_COLS}`} cells={["Name", "Price", "+ Time", "+ Hair packs", "Shown to client", "", ""]} />
      <div className="divide-y divide-line rounded-xl border border-line">
        {options.map((o) => (
          <AdminForm key={o.id} action={saveOption} layout="row" trackChanges className={`p-3 ${OPTION_COLS} ${o.active ? "" : "bg-paper/60"}`}>
            <input type="hidden" name="id" value={o.id} />
            <Cell label="Name" className={wide}>
              <Input name="label" defaultValue={o.label} required maxLength={60} />
            </Cell>
            <Cell label="Price">
              <PoundsInput name="price" defaultValue={penceToPounds(o.pricePence)} />
            </Cell>
            <Cell label="+ Time (minutes)">
              <MinutesInput name="duration" defaultValue={o.durationMin} />
            </Cell>
            <Cell label="+ Hair packs">
              <CountInput name="hairPacks" defaultValue={o.hairPacks} />
            </Cell>
            <Cell label="Shown to client" className={wide}>
              <Input name="description" defaultValue={o.description ?? ""} placeholder="Optional note" />
            </Cell>
            <OfferedToggle checked={o.active} />
          </AdminForm>
        ))}

        <AdminForm action={createOption} layout="row" submitLabel="Add" variant="secondary" className={`bg-paper/40 p-3 ${OPTION_COLS}`}>
          <input type="hidden" name="serviceId" value={serviceId} />
          <input type="hidden" name="kind" value={kind} />
          <Cell label={`New ${kind}`} className={wide}>
            <Input name="label" required maxLength={60} placeholder={`Add ${/^[aeiou]/.test(kind) ? "an" : "a"} ${kind}…`} />
          </Cell>
          <Cell label="Price">
            <PoundsInput name="price" defaultValue="0" />
          </Cell>
          <Cell label="+ Time (minutes)">
            <MinutesInput name="duration" defaultValue={0} />
          </Cell>
          {/* Hair packs, note and Offered are set on the new row once it's added. */}
          <span className="hidden @4xl:col-span-3 @4xl:block" />
        </AdminForm>
      </div>
    </div>
  );
}

export interface VariantGroup {
  size: string;
  rows: { id: string; length: string; durationMin: number; hairPacks: number; active: boolean }[];
}

/** Size × length combinations, grouped by size in the service's own order. */
export function VariantTable({ groups }: { groups: VariantGroup[] }) {
  return (
    <div className="@container space-y-5">
      {groups.map((g) => (
        <section key={g.size}>
          <h3 className="mb-2 text-sm font-semibold">{g.size}</h3>
          <HeaderRow className={`@2xl:grid ${VARIANT_COLS}`} cells={["Length", "Time", "Hair packs", "", ""]} />
          <div className="divide-y divide-line rounded-xl border border-line">
            {g.rows.map((v) => (
              <AdminForm key={v.id} action={saveVariant} layout="row" trackChanges className={`p-3 ${VARIANT_COLS} ${v.active ? "" : "bg-paper/60"}`}>
                <input type="hidden" name="id" value={v.id} />
                <p className={`col-span-2 self-center font-medium @2xl:col-span-1 ${v.active ? "" : "text-muted"}`}>{v.length}</p>
                <Cell label="Time (minutes)" table="@2xl">
                  <MinutesInput name="duration" defaultValue={v.durationMin} />
                </Cell>
                <Cell label="Hair packs" table="@2xl">
                  <CountInput name="hairPacks" defaultValue={v.hairPacks} />
                </Cell>
                <OfferedToggle checked={v.active} />
              </AdminForm>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
