 import "server-only";
import { cacheLife } from "next/cache";
import { env } from "../env";

export interface Route {
  miles: number;
  minutes: number;
}

const METRES_PER_MILE = 1609.344;

/**
 * One-way driving distance and time between two UK postcodes.
 * Uses Google Distance Matrix when configured; otherwise estimates from postcodes.io
 * coordinates (straight line × road factor) so development works without keys.
 * Returns null when a postcode cannot be found.
 */
export async function drivingRoute(fromPostcode: string, toPostcode: string): Promise<Route | null> {
  "use cache";
  cacheLife("weeks");
  const key = env().GOOGLE_MAPS_API_KEY;
  return key ? googleRoute(fromPostcode, toPostcode, key) : estimatedRoute(fromPostcode, toPostcode);
}

async function googleRoute(from: string, to: string, key: string): Promise<Route | null> {
  const url = new URL("https://maps.googleapis.com/maps/api/distancematrix/json");
  url.search = new URLSearchParams({ origins: `${from}, UK`, destinations: `${to}, UK`, units: "imperial", key }).toString();
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Distance Matrix ${res.status}`);
  const element = (await res.json()).rows?.[0]?.elements?.[0];
  if (element?.status !== "OK") return null;
  return { miles: element.distance.value / METRES_PER_MILE, minutes: element.duration.value / 60 };
}

const ROAD_FACTOR = 1.3;
const AVERAGE_MPH = 25;

async function estimatedRoute(from: string, to: string): Promise<Route | null> {
  const res = await fetch("https://api.postcodes.io/postcodes", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ postcodes: [from, to] }),
  });
  if (!res.ok) throw new Error(`postcodes.io ${res.status}`);
  const [a, b] = ((await res.json()).result as { result: { latitude: number; longitude: number } | null }[]).map((r) => r.result);
  if (!a || !b) return null;
  const miles = haversineMiles(a, b) * ROAD_FACTOR;
  return { miles, minutes: (miles / AVERAGE_MPH) * 60 + 5 };
}

function haversineMiles(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(h));
}
