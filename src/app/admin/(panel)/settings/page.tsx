import { AdminForm } from "@/components/admin/admin-form";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import { PageHeader, Panel } from "@/components/admin/ui";
import { penceToPounds } from "@/domain/money";
import type { TravelZone } from "@/domain/travel";
import { getBusiness } from "@/server/settings";
import { removeTravelZone, saveBookingRules, saveBusiness, savePolicyText, saveTravelZone } from "./actions";

export const metadata = { title: "Settings" };

const NEW_ZONE: TravelZone = { id: "", name: "", model: "comfort", postcodePrefixes: [], fixedFeePence: 0, callOutPence: 0, perMilePence: 0 };

function NumberField({ label, name, value, hint, step = "1" }: { label: string; name: string; value: number; hint?: string; step?: string }) {
  return (
    <Field label={label} hint={hint}>
      <Input name={name} type="number" min="0" step={step} defaultValue={value} required />
    </Field>
  );
}

function ZoneForm({ zone }: { zone: TravelZone }) {
  return (
    <AdminForm action={saveTravelZone} submitLabel={zone.id ? "Save zone" : "Add zone"}>
      <input type="hidden" name="id" value={zone.id} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Name">
          <Input name="name" defaultValue={zone.name} required />
        </Field>
        <Field label="Pricing">
          <Select name="model" defaultValue={zone.model}>
            <option value="comfort">Comfort (flat fee)</option>
            <option value="mileage">Mileage</option>
          </Select>
        </Field>
        <Field label="Postcodes" hint='Outward codes or areas, comma-separated. "*" = everywhere else.'>
          <Input name="postcodePrefixes" defaultValue={zone.postcodePrefixes.join(", ")} required />
        </Field>
        <NumberField label="Flat fee (£)" name="fixedFee" value={penceToPounds(zone.fixedFeePence)} step="0.01" />
        <NumberField label="Call-out (£)" name="callOut" value={penceToPounds(zone.callOutPence)} step="0.01" />
        <NumberField label="Per mile (£)" name="perMile" value={penceToPounds(zone.perMilePence)} step="0.01" />
      </div>
    </AdminForm>
  );
}

/** Profile links shown in the footer, on Contact and on the link-in-bio page. Leave one blank to hide it. */
const SOCIALS = [
  { name: "instagramUrl", label: "Instagram", placeholder: "https://www.instagram.com/yourname" },
  { name: "tiktokUrl", label: "TikTok", placeholder: "https://www.tiktok.com/@yourname" },
  { name: "facebookUrl", label: "Facebook", placeholder: "https://www.facebook.com/yourpage" },
  { name: "youtubeUrl", label: "YouTube", placeholder: "https://www.youtube.com/@yourchannel" },
  { name: "xUrl", label: "X", placeholder: "https://x.com/yourname" },
  { name: "threadsUrl", label: "Threads", placeholder: "https://www.threads.net/@yourname" },
] as const;

export default async function SettingsPage() {
  const { settings: s, zones, policies } = await getBusiness();

  return (
    <>
      <PageHeader title="Settings" description="Business details, booking rules, travel and policies." />
      <div className="space-y-6">
        <Panel title="Business details">
          <AdminForm action={saveBusiness}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Business name">
                <Input name="businessName" defaultValue={s.businessName} required />
              </Field>
              <Field label="Contact email">
                <Input name="contactEmail" type="email" defaultValue={s.contactEmail} required />
              </Field>
              <Field label="WhatsApp number" hint="International format, e.g. 447700900123">
                <Input name="whatsappNumber" defaultValue={s.whatsappNumber ?? ""} />
              </Field>
              <Field label="Service area (public)">
                <Input name="serviceArea" defaultValue={s.serviceArea} required />
              </Field>
              {SOCIALS.map(({ name, label, placeholder }) => (
                <Field key={name} label={`${label} URL`}>
                  <Input name={name} type="url" inputMode="url" defaultValue={s[name] ?? ""} placeholder={placeholder} />
                </Field>
              ))}
              <Field label="Studio postcode" hint="Used to work out travel distance.">
                <Input name="studioPostcode" defaultValue={s.studioPostcode} required />
              </Field>
            </div>
            <Field label="Studio address" hint="Only sent in confirmation emails, never shown publicly.">
              <Textarea name="studioAddress" defaultValue={s.studioAddress} required />
            </Field>
            <Field label="Bank transfer details" hint="Shown in confirmations for paying the balance.">
              <Textarea name="bankDetails" defaultValue={s.bankDetails ?? ""} />
            </Field>
            <div className="space-y-4 border-t border-line pt-5">
              <div>
                <h3 className="text-sm font-semibold">Legal details</h3>
                <p className="text-sm text-muted">
                  Shown in your <a href="/terms" target="_blank" className="underline underline-offset-4">Terms</a> and{" "}
                  <a href="/privacy" target="_blank" className="underline underline-offset-4">Privacy policy</a>. UK law requires them when you take bookings online.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Legal name" hint="Who clients book with, e.g. “Jane Doe, trading as Favourica Hair & Beauty” or your company name and number.">
                  <Input name="legalName" defaultValue={s.legalName ?? ""} />
                </Field>
                <Field label="ICO registration number" hint="From your data protection fee registration at ico.org.uk. Leave blank if not registered yet.">
                  <Input name="icoNumber" defaultValue={s.icoNumber ?? ""} placeholder="e.g. ZA123456" />
                </Field>
              </div>
              <Field label="Business address for legal notices" hint="Shown publicly. Use a correspondence or registered address if you don't want to show your home or studio.">
                <Textarea name="legalAddress" defaultValue={s.legalAddress ?? ""} className="min-h-20" />
              </Field>
            </div>
          </AdminForm>
        </Panel>

        <Panel title="Booking rules" description="Deposits, notice and how far ahead clients can book.">
          <AdminForm action={saveBookingRules}>
            <div className="grid gap-4 sm:grid-cols-3">
              <NumberField label="Deposit (£)" name="deposit" value={penceToPounds(s.depositPence)} step="0.01" />
              <NumberField
                label="Change window (hours)"
                name="cancellationWindowHours"
                value={s.cancellationWindowHours}
                hint="Free reschedule until this many hours before."
              />
              <NumberField label="Reschedules allowed" name="maxReschedules" value={s.maxReschedules} />
              <NumberField label="Slot interval (min)" name="slotStepMin" value={s.slotStepMin} />
              <NumberField label="Buffer after each booking (min)" name="bufferMin" value={s.bufferMin} />
              <NumberField label="Minimum notice (hours)" name="minNoticeHours" value={s.minNoticeHours} />
              <NumberField label="Book ahead (days)" name="bookingHorizonDays" value={s.bookingHorizonDays} />
              <NumberField label="Max bookings per day" name="maxBookingsPerDay" value={s.maxBookingsPerDay} />
              <NumberField label="Unpaid hold (min)" name="slotHoldMinutes" value={s.slotHoldMinutes} />
              <NumberField label="Quote payment window (hours)" name="quotePaymentHours" value={s.quotePaymentHours} />
              <NumberField label="Max travel radius (miles)" name="maxRadiusMiles" value={s.maxRadiusMiles} />
              <NumberField label="Home-service minimum (£)" name="homeMinSpend" value={penceToPounds(s.homeMinSpendPence)} step="0.01" />
            </div>
            <Checkbox
              name="travelFeeInDeposit"
              defaultChecked={s.travelFeeInDeposit}
              label="Take the travel fee with the deposit (otherwise it's paid on the day)"
            />
          </AdminForm>
        </Panel>

        <Panel title="Travel zones" description="The most specific match wins: an exact outward code (DE22) beats an area (DE), which beats “*”." flush>
          <div className="divide-y divide-line">
            {zones.map((zone) => (
              <div key={zone.id} className="space-y-3 p-5">
                <ZoneForm zone={zone} />
                <AdminForm action={removeTravelZone} submitLabel="Remove zone" variant="danger" confirm={`Remove ${zone.name}?`}>
                  <input type="hidden" name="id" value={zone.id} />
                </AdminForm>
              </div>
            ))}
            <div className="bg-paper/60 p-5">
              <p className="mb-3 text-sm font-semibold">Add a zone</p>
              <ZoneForm zone={NEW_ZONE} />
            </div>
          </div>
        </Panel>

        <Panel title="Policies" description="Shown on the policies page and before clients book." flush>
          <div className="divide-y divide-line">
            {policies.map((p) => (
              <div key={p.id} className="p-5">
                <AdminForm action={savePolicyText}>
                  <input type="hidden" name="id" value={p.id} />
                  <Field label="Title">
                    <Input name="title" defaultValue={p.title} required />
                  </Field>
                  <Field label="Text">
                    <Textarea name="body" defaultValue={p.body} required />
                  </Field>
                </AdminForm>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
}
