"use server";

import { z } from "zod";
import { adminAction, fields } from "@/server/auth/admin-action";
import { addOption, setServicePhoto, updateOption, updateService, updateVariant } from "@/server/catalogue/admin";
import { imageFile } from "@/server/media";

export const saveService = adminAction(
  z.object({
    id: fields.id,
    name: z.string().trim().min(2).max(100),
    description: fields.optionalText,
    basePrice: fields.pounds,
    baseDuration: fields.minutes,
    hairAdvice: fields.optionalText,
    active: fields.checkbox,
  }),
  ({ id, basePrice, baseDuration, ...rest }) => updateService(id, { ...rest, basePricePence: basePrice, baseDurationMin: baseDuration }),
);

export const saveOption = adminAction(
  z.object({
    id: fields.id,
    label: z.string().trim().min(1).max(60),
    description: fields.optionalText,
    price: fields.pounds,
    duration: fields.minutes,
    hairPacks: fields.count,
    active: fields.checkbox,
  }),
  ({ id, price, duration, ...rest }) => updateOption(id, { ...rest, pricePence: price, durationMin: duration }),
);

export const saveVariant = adminAction(
  z.object({ id: fields.id, duration: fields.minutes, hairPacks: fields.count, active: fields.checkbox }),
  ({ id, duration, ...rest }) => updateVariant(id, { ...rest, durationMin: duration }),
);

export const createOption = adminAction(
  z.object({
    serviceId: fields.id,
    kind: z.enum(["size", "length", "count", "extra"]),
    label: z.string().trim().min(1).max(60),
    price: fields.pounds,
    duration: fields.minutes,
  }),
  async ({ serviceId, kind, label, price, duration }) => {
    await addOption({ serviceId, kind, label, pricePence: price, durationMin: duration });
    return "Added";
  },
);

export const uploadServicePhoto = adminAction(z.object({ id: fields.id, photo: imageFile }), async ({ id, photo }) => {
  await setServicePhoto(id, photo);
  return "Photo updated";
});

export const removeServicePhoto = adminAction(z.object({ id: fields.id }), async ({ id }) => {
  await setServicePhoto(id, null);
  return "Photo removed";
});
