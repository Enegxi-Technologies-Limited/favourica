import { Checkbox, ChoicePills, Field, Input, Select, Textarea } from "@/components/ui/form";
import { RATINGS, REVIEW_SOURCES } from "@/domain/reviews";

export interface ReviewDefaults {
  clientName?: string;
  rating?: number;
  body?: string;
  serviceId?: string | null;
  source?: string | null;
  reviewedOn: string;
  published?: boolean;
}

/** The fields shared by the add and edit review forms. */
export function ReviewFields({ defaults, styles }: { defaults: ReviewDefaults; styles: { id: string; name: string }[] }) {
  return (
    <>
      <Field label="Client's name" hint="Shown as first name and last initial, e.g. Amara T.">
        <Input name="clientName" defaultValue={defaults.clientName} required maxLength={80} autoComplete="off" />
      </Field>
      <ChoicePills legend="Rating" name="rating" defaultValue={String(defaults.rating ?? 5)} options={RATINGS.map((r) => ({ value: String(r), label: `${r} ★` }))} />
      <Field label="What they said" hint="Paste it as they wrote it.">
        <Textarea name="body" defaultValue={defaults.body} required maxLength={2000} rows={4} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Style">
          <Select name="serviceId" defaultValue={defaults.serviceId ?? ""}>
            <option value="">Not tagged</option>
            {styles.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Where it came from">
          <Select name="source" defaultValue={defaults.source ?? ""}>
            <option value="">Not shown</option>
            {REVIEW_SOURCES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Date">
        <Input name="reviewedOn" type="date" defaultValue={defaults.reviewedOn} required />
      </Field>
      <Checkbox name="published" label="Show on the website" defaultChecked={defaults.published ?? true} />
    </>
  );
}
