import "server-only";
import { asc, eq, gte } from "drizzle-orm";
import { io, updateTag } from "next/cache";
import type { WeeklyHours } from "@/domain/availability";
import { db, schema } from "../db";
import { BUSINESS_TAG, type Settings } from "./index";

const { settings, weeklyHours, timeOff, travelZones, policies } = schema;

export type SettingsPatch = Partial<Omit<Settings, "id" | "updatedAt">>;

export async function updateSettings(patch: SettingsPatch) {
  await db.update(settings).set(patch).where(eq(settings.id, 1));
  updateTag(BUSINESS_TAG);
}

/** Replaces the whole weekly timetable in one transaction. */
export async function replaceWeeklyHours(rows: WeeklyHours[]) {
  await db.transaction(async (tx) => {
    await tx.delete(weeklyHours);
    if (rows.length) await tx.insert(weeklyHours).values(rows);
  });
  updateTag(BUSINESS_TAG);
}

export async function listUpcomingTimeOff() {
  await io();
  return db.select().from(timeOff).where(gte(timeOff.endsAt, new Date())).orderBy(asc(timeOff.startsAt));
}

export const addTimeOff = (startsAt: Date, endsAt: Date, reason: string | null) => db.insert(timeOff).values({ startsAt, endsAt, reason });

export const removeTimeOff = (id: string) => db.delete(timeOff).where(eq(timeOff.id, id));

type ZoneInput = Omit<typeof travelZones.$inferInsert, "id" | "sortOrder">;

export async function saveZone(id: string | null, zone: ZoneInput) {
  if (id) await db.update(travelZones).set(zone).where(eq(travelZones.id, id));
  else await db.insert(travelZones).values({ ...zone, sortOrder: await db.$count(travelZones) });
  updateTag(BUSINESS_TAG);
}

export async function deleteZone(id: string) {
  await db.delete(travelZones).where(eq(travelZones.id, id));
  updateTag(BUSINESS_TAG);
}

export async function savePolicy(id: string, patch: { title: string; body: string }) {
  await db.update(policies).set(patch).where(eq(policies.id, id));
  updateTag(BUSINESS_TAG);
}
