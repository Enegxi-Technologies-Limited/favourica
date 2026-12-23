"use server";

import { z } from "zod";
import { normalisePostcode } from "@/domain/travel";
import { adminAction, fields } from "@/server/auth/admin-action";
import { deleteZone, savePolicy, saveZone, updateSettings } from "@/server/settings/admin";

const postcode = z.string().transform((v, ctx) => {
  const normalised = normalisePostcode(v);
  if (!normalised) {
    ctx.addIssue({ code: "custom", message: "Enter a valid UK postcode" });
    return z.NEVER;
  }
  return normalised;
});
const url = z.union([z.url(), z.literal("")]).transform((v) => v || null);

export const saveBusiness = adminAction(
  z.object({
    businessName: z.string().trim().min(2).max(100),
    contactEmail: z.email(),
    whatsappNumber: fields.optionalText,
    instagramUrl: url,
    tiktokUrl: url,
    facebookUrl: url,
    youtubeUrl: url,
    xUrl: url,
    threadsUrl: url,
    serviceArea: z.string().trim().min(2).max(100),
    studioPostcode: postcode,
    studioAddress: z.string().trim().min(5).max(300),
    bankDetails: fields.optionalText,
    legalName: fields.optionalText,
    legalAddress: fields.optionalText,
    icoNumber: fields.optionalText,
  }),
  (data) => updateSettings(data),
);

export const saveBookingRules = adminAction(
  z.object({
    deposit: fields.pounds,
    travelFeeInDeposit: fields.checkbox,
    cancellationWindowHours: fields.count,
    maxReschedules: fields.count,
    slotStepMin: z.coerce.number().int().min(5).max(120),
    bufferMin: fields.minutes,
    minNoticeHours: fields.count,
    bookingHorizonDays: z.coerce.number().int().min(7).max(365),
    maxBookingsPerDay: z.coerce.number().int().min(1).max(20),
    slotHoldMinutes: z.coerce.number().int().min(5).max(60),
    quotePaymentHours: z.coerce.number().int().min(1).max(168),
    maxRadiusMiles: z.coerce.number().int().min(1).max(200),
    homeMinSpend: fields.pounds,
  }),
  ({ deposit, homeMinSpend, ...rest }) => updateSettings({ ...rest, depositPence: deposit, homeMinSpendPence: homeMinSpend }),
);

const zone = z.object({
  id: z.union([fields.id, z.literal("")]).transform((v) => v || null),
  name: z.string().trim().min(2).max(60),
  model: z.enum(["comfort", "mileage"]),
  postcodePrefixes: z.string().transform((v) => v.split(",").map((p) => p.trim().toUpperCase()).filter(Boolean)),
  fixedFee: fields.pounds,
  callOut: fields.pounds,
  perMile: fields.pounds,
});

export const saveTravelZone = adminAction(zone, ({ id, fixedFee, callOut, perMile, ...rest }) =>
  saveZone(id, { ...rest, fixedFeePence: fixedFee, callOutPence: callOut, perMilePence: perMile }),
);

export const removeTravelZone = adminAction(z.object({ id: fields.id }), async ({ id }) => {
  await deleteZone(id);
  return "Zone removed";
});

export const savePolicyText = adminAction(
  z.object({ id: fields.id, title: z.string().trim().min(2).max(80), body: z.string().trim().min(5).max(1000) }),
  ({ id, ...rest }) => savePolicy(id, rest),
);
