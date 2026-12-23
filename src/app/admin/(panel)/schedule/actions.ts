"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ukInstant } from "@/domain/time";
import { adminAction, fields } from "@/server/auth/admin-action";
import { addTimeOff, removeTimeOff, replaceWeeklyHours } from "@/server/settings/admin";

const clockToMinutes = z
  .string()
  .regex(/^\d{2}:\d{2}$/)
  .transform((v) => Number(v.slice(0, 2)) * 60 + Number(v.slice(3)));

const day = z.object({ open: fields.checkbox, from: clockToMinutes, to: clockToMinutes });

export const saveHours = adminAction(
  z.object(Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [`d${d}`, day])) as Record<`d${number}`, typeof day>),
  async (week) => {
    const rows = Object.entries(week)
      .filter(([, d]) => d.open)
      .map(([key, d]) => {
        if (d.to <= d.from) throw new Error("Closing time must be after opening time.");
        return { weekday: Number(key.slice(1)), openMinute: d.from, closeMinute: d.to };
      });
    await replaceWeeklyHours(rows);
  },
);

const dateKey = z.iso.date();

export const createTimeOff = adminAction(
  z.object({ from: dateKey, to: dateKey, reason: fields.optionalText }),
  async ({ from, to, reason }) => {
    if (to < from) throw new Error("The end date must be on or after the start date.");
    // Whole UK days: from the start of the first day to the end of the last.
    await addTimeOff(ukInstant(from, 0), ukInstant(to, 24 * 60), reason);
    revalidatePath("/admin/schedule");
    return "Days blocked";
  },
);

export const deleteTimeOff = adminAction(z.object({ id: fields.id }), async ({ id }) => {
  await removeTimeOff(id);
  revalidatePath("/admin/schedule");
  return "Removed";
});
