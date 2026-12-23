import { notFound } from "next/navigation";
import { z } from "zod";
import { AdminForm } from "@/components/admin/admin-form";
import { MinutesInput, PoundsInput } from "@/components/admin/inputs";
import { PhotoField } from "@/components/admin/photo-field";
import { PageHeader, Panel } from "@/components/admin/ui";
import { ServicePlaceholder } from "@/components/site/service-image";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Badge } from "@/components/ui/primitives";
import { penceToPounds } from "@/domain/money";
import { getServiceForAdmin } from "@/server/catalogue/admin";
import { ACCEPTED_IMAGE_TYPES, MAX_UPLOAD_BYTES } from "@/server/media";
import { removeServicePhoto, saveService, uploadServicePhoto } from "../actions";
import { OptionTable, VariantTable, type VariantGroup } from "./option-table";

export const metadata = { title: "Edit service" };

const KINDS = {
  size: { title: "Sizes", description: "The price for each braid size." },
  length: { title: "Lengths", description: "Added to the size price." },
  count: { title: "Number of braids", description: "The price for each choice." },
  extra: { title: "Extras", description: "Optional add-ons the client can choose." },
} as const;

const BASE_HINTS = {
  sized: { price: "Added on top of the size and length. Usually £0.", duration: "Added on top of the combination's time. Usually 0." },
  count: { price: "Added on top of the chosen count. Usually £0.", duration: "Added on top of each option's time." },
  from: { price: "Shown as \"from £…\"; you confirm the final price with the client.", duration: "Used to find a free slot." },
  custom: { price: "Not shown: clients send an enquiry instead.", duration: "Not used for enquiries." },
} as const;

export default async function ServiceEditPage({ params }: PageProps<"/admin/services/[id]">) {
  const id = z.uuid().safeParse((await params).id);
  const data = id.success ? await getServiceForAdmin(id.data) : undefined;
  if (!data) notFound();
  const { service, options, variants } = data;
  const kinds = service.pricingType === "sized" ? (["size", "length", "extra"] as const) : service.pricingType === "count" ? (["count", "extra"] as const) : [];
  const hints = BASE_HINTS[service.pricingType];

  // Options arrive in the owner's order; combinations follow it (Small → Large, Shoulder → Waist).
  const position = new Map(options.map((o, i) => [o.id, i]));
  const label = (optionId: string) => options.find((o) => o.id === optionId)?.label ?? "Removed option";
  const order = (optionId: string) => position.get(optionId) ?? Infinity;
  const groups: VariantGroup[] = [];
  for (const v of variants.toSorted((a, b) => order(a.sizeOptionId) - order(b.sizeOptionId) || order(a.lengthOptionId) - order(b.lengthOptionId))) {
    const size = label(v.sizeOptionId);
    if (groups.at(-1)?.size !== size) groups.push({ size, rows: [] });
    groups.at(-1)!.rows.push({ id: v.id, length: label(v.lengthOptionId), durationMin: v.durationMin, hairPacks: v.hairPacks, active: v.active });
  }

  return (
    <>
      <PageHeader
        back={{ href: "/admin/services", label: "Services & prices" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {service.name}
            {service.active ? <Badge tone="green">Offered</Badge> : <Badge tone="grey">Hidden from clients</Badge>}
          </span>
        }
      />
      <div className="space-y-6">
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <Panel title="Details">
            <AdminForm action={saveService} trackChanges>
              <input type="hidden" name="id" value={service.id} />
              <Field label="Name">
                <Input name="name" defaultValue={service.name} required minLength={2} maxLength={100} />
              </Field>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line px-4 py-3">
                <input type="checkbox" name="active" defaultChecked={service.active} className="mt-0.5 size-5 shrink-0 accent-coral-dark" />
                <span className="text-sm">
                  <span className="block font-semibold">Offered</span>
                  <span className="text-muted">Shown on the website and open for booking. Untick to hide it without losing its prices.</span>
                </span>
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={service.pricingType === "from" ? "From price" : "Base price"} hint={hints.price}>
                  <PoundsInput name="basePrice" defaultValue={penceToPounds(service.basePricePence)} />
                </Field>
                <Field label="Base time (minutes)" hint={hints.duration}>
                  <MinutesInput name="baseDuration" defaultValue={service.baseDurationMin} />
                </Field>
              </div>
              <Field label="Description" hint="Shown under the style's name on the website.">
                <Textarea name="description" defaultValue={service.description ?? ""} />
              </Field>
              <Field label="Hair advice" hint='Shown on the "What hair do I need?" card: brand and colour codes.'>
                <Textarea name="hairAdvice" defaultValue={service.hairAdvice ?? ""} />
              </Field>
            </AdminForm>
          </Panel>

          <Panel title="Photo" description="Shown on the services page and when booking.">
            <PhotoField
              id={service.id}
              photoUrl={service.photoUrl}
              accept={ACCEPTED_IMAGE_TYPES}
              maxMb={MAX_UPLOAD_BYTES / 1024 / 1024}
              fallback={<ServicePlaceholder name={service.name} />}
              upload={uploadServicePhoto}
              remove={removeServicePhoto}
            />
          </Panel>
        </div>

        {kinds.map((kind) => (
          <Panel key={kind} title={KINDS[kind].title} description={KINDS[kind].description}>
            <OptionTable serviceId={service.id} kind={kind} options={options.filter((o) => o.kind === kind)} />
          </Panel>
        ))}

        {service.pricingType === "sized" && (
          <Panel
            title="Combinations"
            description="The appointment time and hair packs for each size and length. Extras add their own on top. Untick a combination to stop offering it."
          >
            <VariantTable groups={groups} />
          </Panel>
        )}

        {kinds.length === 0 && <p className="text-sm text-muted">This service has no options; set its price and time above.</p>}
      </div>
    </>
  );
}
