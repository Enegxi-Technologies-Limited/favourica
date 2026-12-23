import type { Pence } from "./money";
import { fail, ok, type Result } from "./result";

const UK_POSTCODE = /^([A-Z]{1,2}\d[A-Z\d]?) ?(\d[A-Z]{2})$/;

/** Returns "DE22 1AB" style postcode, or null if it is not a valid UK postcode. */
export function normalisePostcode(input: string): string | null {
  const match = input.trim().toUpperCase().replace(/\s+/g, " ").match(UK_POSTCODE);
  return match ? `${match[1]} ${match[2]}` : null;
}

export const outwardCode = (postcode: string) => postcode.split(" ")[0];

export type TravelModel = "comfort" | "mileage";

export interface TravelZone {
  id: string;
  name: string;
  model: TravelModel;
  /**
   * Which postcodes the zone covers. Each entry is an outward code ("DE22"),
   * a postcode area ("DE"), or "*" to cover everything not matched elsewhere.
   */
  postcodePrefixes: string[];
  fixedFeePence: Pence;
  callOutPence: Pence;
  perMilePence: Pence;
}

function matchStrength(prefix: string, outward: string): number {
  if (prefix === "*") return 1;
  if (prefix === outward) return 3;
  if (/^[A-Z]+$/.test(prefix) && outward.replace(/\d.*$/, "") === prefix) return 2;
  return 0;
}

/** Picks the most specific zone: exact outward code beats area, area beats catch-all. */
export function matchZone(zones: TravelZone[], postcode: string): TravelZone | null {
  const outward = outwardCode(postcode);
  let best: { zone: TravelZone; strength: number } | null = null;
  for (const zone of zones) {
    const strength = Math.max(0, ...zone.postcodePrefixes.map((p) => matchStrength(p.trim().toUpperCase(), outward)));
    if (strength > (best?.strength ?? 0)) best = { zone, strength };
  }
  return best?.zone ?? null;
}

/** Comfort: flat fee. Mileage: call-out + round trip miles × rate. */
export function travelFee(zone: TravelZone, oneWayMiles: number): Pence {
  if (zone.model === "comfort") return zone.fixedFeePence;
  return zone.callOutPence + Math.round(oneWayMiles * 2 * zone.perMilePence);
}

export interface HomeServiceRules {
  maxRadiusMiles: number;
  minSpendPence: Pence;
}

export interface HomeServiceAssessment {
  postcode: string;
  zone: TravelZone;
  oneWayMiles: number;
  oneWayMinutes: number;
  feePence: Pence;
}

export type HomeServiceError = "invalid_postcode" | "outside_area" | "below_min_spend";

export function assessHomeService(input: {
  postcode: string;
  route: { miles: number; minutes: number };
  zones: TravelZone[];
  rules: HomeServiceRules;
  /** Service price before travel; omitted when only checking coverage. */
  servicePence?: Pence;
}): Result<HomeServiceAssessment, HomeServiceError> {
  const postcode = normalisePostcode(input.postcode);
  if (!postcode) return fail("invalid_postcode", "Please enter a valid UK postcode.");

  const zone = matchZone(input.zones, postcode);
  if (!zone || input.route.miles > input.rules.maxRadiusMiles) {
    return fail("outside_area", "That postcode is outside our home-service area. Send us a request instead.");
  }
  if (input.servicePence !== undefined && input.servicePence < input.rules.minSpendPence) {
    return fail("below_min_spend", "Home service is available for bookings above the minimum spend.");
  }

  const oneWayMiles = Math.round(input.route.miles * 10) / 10;
  return ok({
    postcode,
    zone,
    oneWayMiles,
    oneWayMinutes: Math.ceil(input.route.minutes),
    feePence: travelFee(zone, oneWayMiles),
  });
}
