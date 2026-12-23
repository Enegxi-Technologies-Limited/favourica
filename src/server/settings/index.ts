import "server-only";
import { asc } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import type { WeeklyHours } from "@/domain/availability";
import type { TravelZone } from "@/domain/travel";
import { db, schema } from "../db";

export type Settings = typeof schema.settings.$inferSelect;
export type Policy = typeof schema.policies.$inferSelect;

export interface BusinessConfig {
  settings: Settings;
  policies: Policy[];
  zones: TravelZone[];
  hours: WeeklyHours[];
}

/** Cache tag invalidated whenever the owner edits settings, policies, zones or hours. */
export const BUSINESS_TAG = "business";

export async function getBusiness(): Promise<BusinessConfig> {
  "use cache";
  cacheLife("days");
  cacheTag(BUSINESS_TAG);

  const [settings, policies, zones, hours] = await Promise.all([
    db.query.settings.findFirst(),
    db.select().from(schema.policies).orderBy(asc(schema.policies.sortOrder)),
    db.select().from(schema.travelZones).orderBy(asc(schema.travelZones.sortOrder)),
    db
      .select({ weekday: schema.weeklyHours.weekday, openMinute: schema.weeklyHours.openMinute, closeMinute: schema.weeklyHours.closeMinute })
      .from(schema.weeklyHours)
      .orderBy(asc(schema.weeklyHours.weekday), asc(schema.weeklyHours.openMinute)),
  ]);
  if (!settings) throw new Error("Business settings are missing. Run `npm run db:seed`.");
  return { settings, policies, zones, hours };
}
