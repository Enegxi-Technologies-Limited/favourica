"use server";

import { z } from "zod";
import { normaliseEmail, normaliseInstagram, normalisePhone } from "@/domain/contact";
import type { Pence } from "@/domain/money";
import { fail, ok, type Result } from "@/domain/result";
import type { DayAvailability } from "@/domain/availability";
import { getAvailability } from "@/server/availability";
import { checkHomeService, planAppointment } from "@/server/bookings/plan";
import { createBooking } from "@/server/bookings/service";
import { createEnquiry } from "@/server/enquiries";

// Every action is a public endpoint: inputs are validated here and prices are always recomputed server-side.

const selection = z.object({ serviceId: z.uuid(), optionIds: z.array(z.uuid()).max(12) });
const location = z.discriminatedUnion("type", [
  z.object({ type: z.literal("studio") }),
  z.object({ type: z.literal("home"), postcode: z.string().trim().max(10), address: z.string().trim().max(200).optional() }),
]);
// The browser sends E.164 (+44…) from the country picker; a bare national number is read as UK.
const phone = z.string().max(30).transform((value, ctx) => {
  const normalised = normalisePhone(value);
  if (!normalised) {
    ctx.addIssue({ code: "custom", message: "Please enter a valid mobile number." });
    return z.NEVER;
  }
  return normalised;
});
const contact = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(100),
  email: z.email("Please enter a valid email.").transform(normaliseEmail),
  phone,
});

const invalid = (error: z.ZodError) => fail("invalid", error.issues[0]?.message ?? "Please check your details.");

export interface HomeServiceQuote {
  postcode: string;
  zoneName: string;
  model: "comfort" | "mileage";
  miles: number;
  feePence: Pence;
}

export async function checkPostcode(postcode: string, servicePence?: number): Promise<Result<HomeServiceQuote>> {
  const parsed = z.object({ postcode: z.string().max(10), servicePence: z.number().int().nonnegative().optional() }).safeParse({ postcode, servicePence });
  if (!parsed.success) return invalid(parsed.error);
  const result = await checkHomeService(parsed.data.postcode, parsed.data.servicePence);
  if (!result.ok) return result;
  const { zone, oneWayMiles, feePence } = result.value;
  return ok({ postcode: result.value.postcode, zoneName: zone.name, model: zone.model, miles: oneWayMiles, feePence });
}

export async function fetchSlots(input: { selection: z.input<typeof selection>; location: z.input<typeof location> }): Promise<Result<DayAvailability[]>> {
  const parsed = z.object({ selection, location }).safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const plan = await planAppointment(parsed.data.selection, parsed.data.location);
  if (!plan.ok) return plan;
  return ok(await getAvailability(plan.value.shape));
}

const bookingInput = z.object({
  selection,
  location,
  startAt: z.iso.datetime().transform((v) => new Date(v)),
  client: contact.extend({
    instagram: z.string().max(60).optional().transform((v) => (v ? normaliseInstagram(v) : undefined)),
    smsOptIn: z.boolean(),
  }),
  notes: z.string().max(1000).optional(),
  hairAgreed: z.boolean(),
  policyAgreed: z.boolean(),
  payInFull: z.boolean().default(false),
  source: z.string().max(60).optional(),
});

export async function submitBooking(input: z.input<typeof bookingInput>): Promise<Result<{ redirectUrl: string }>> {
  const parsed = bookingInput.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  return createBooking(parsed.data);
}

const enquiryInput = contact.extend({
  type: z.enum(["custom_style", "outside_area"]),
  postcode: z.string().max(10).optional(),
  message: z.string().trim().min(10, "Tell us a little more about what you'd like.").max(2000),
});

export async function submitEnquiry(input: z.input<typeof enquiryInput>): Promise<Result<true>> {
  const parsed = enquiryInput.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  await createEnquiry(parsed.data);
  return ok(true);
}
