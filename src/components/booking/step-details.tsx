import { useId, useState } from "react";
import { Checkbox, Field, Input, Textarea } from "../ui/form";
import { PhoneInput } from "../ui/phone-input";
import { StepHeading } from "./choice";
import { detailErrors, type BookingFlow, type ClientDetails } from "./use-booking-flow";

type Checked = "name" | "email" | "phone";

export function StepDetails({ flow }: { flow: BookingFlow }) {
  const d = flow.state.details;
  const set = (patch: Partial<ClientDetails>) => flow.dispatch({ type: "details", details: patch });
  const [visited, setVisited] = useState<Set<Checked>>(new Set());
  const errors = detailErrors(d);
  const typed = { name: d.name, email: d.email, phone: d.phone.number };
  const check = (field: Checked) => ({
    onBlur: () => typed[field].trim() && setVisited((v) => new Set(v).add(field)),
    "aria-invalid": visited.has(field) && Boolean(errors[field]),
  });
  const errorFor = (field: Checked) => (visited.has(field) ? errors[field] : undefined);
  const phoneId = useId();

  return (
    <section className="space-y-4">
      <StepHeading title="Your details" intro="We only use these to confirm your booking and reminders." />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" error={errorFor("name")}>
          <Input value={d.name} onChange={(e) => set({ name: e.target.value })} autoComplete="name" autoFocus {...check("name")} />
        </Field>
        <Field label="Mobile" error={errorFor("phone")} htmlFor={phoneId}>
          <PhoneInput id={phoneId} value={d.phone} onChange={(phone) => set({ phone })} placeholder={d.phone.country === "GB" ? "07…" : undefined} {...check("phone")} />
        </Field>
        <Field label="Email" error={errorFor("email")}>
          <Input value={d.email} onChange={(e) => set({ email: e.target.value })} type="email" autoComplete="email" {...check("email")} />
        </Field>
        <Field label="Instagram (optional)">
          <Input value={d.instagram} onChange={(e) => set({ instagram: e.target.value })} placeholder="@yourhandle" />
        </Field>
      </div>
      <Field label="Anything we should know? (optional)" hint="Allergies, your hair type, or a link to an inspiration photo.">
        <Textarea value={d.notes} onChange={(e) => set({ notes: e.target.value })} maxLength={1000} />
      </Field>
      <div className="space-y-1 border-t border-line pt-4">
        <Checkbox label="Text me my confirmation and reminders." checked={d.smsOptIn} onChange={(e) => set({ smsOptIn: e.target.checked })} />
      </div>
    </section>
  );
}
