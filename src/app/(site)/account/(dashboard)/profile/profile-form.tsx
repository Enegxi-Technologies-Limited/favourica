"use client";

import { useId, useState, useTransition } from "react";
import { attempt } from "@/components/attempt";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input } from "@/components/ui/form";
import { phoneFromE164, PhoneInput, phoneToE164, emptyPhone } from "@/components/ui/phone-input";
import { Notice } from "@/components/ui/primitives";
import { updateProfileAction } from "../../actions";

export interface ProfileValues {
  name: string;
  phone: string | null;
  instagram: string | null;
  smsOptIn: boolean;
}

export function ProfileForm({ initial }: { initial: ProfileValues }) {
  const [name, setName] = useState(initial.name);
  const [phone, setPhone] = useState(initial.phone ? phoneFromE164(initial.phone) : emptyPhone);
  const [instagram, setInstagram] = useState(initial.instagram ?? "");
  const [smsOptIn, setSmsOptIn] = useState(initial.smsOptIn);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const phoneId = useId();

  const save = () =>
    startTransition(async () => {
      setMessage(null);
      const e164 = phoneToE164(phone);
      if (!e164) return setMessage({ tone: "error", text: "Please check your mobile number and its country code." });
      const result = await attempt(() => updateProfileAction({ name, phone: e164, instagram, smsOptIn }));
      if (!result) return;
      setMessage(result.ok ? { tone: "success", text: "Saved. Your next booking will use these details." } : { tone: "error", text: result.message });
    });

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      onChange={() => setMessage(null)}
    >
      <Field label="Full name">
        <Input name="name" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="Mobile" htmlFor={phoneId}>
        <PhoneInput id={phoneId} value={phone} onChange={setPhone} autoComplete="tel-national" required />
      </Field>
      <Field label="Instagram (optional)" hint="So we can tag you when we share your style.">
        <Input name="instagram" placeholder="@yourhandle" value={instagram} onChange={(e) => setInstagram(e.target.value)} />
      </Field>
      <Checkbox label="Text me my confirmations and reminders." checked={smsOptIn} onChange={(e) => setSmsOptIn(e.target.checked)} />
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save changes"}
      </Button>
    </form>
  );
}
