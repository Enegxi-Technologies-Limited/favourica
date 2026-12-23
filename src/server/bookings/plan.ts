import "server-only";
import type { AppointmentShape } from "@/domain/availability";
import type { Service } from "@/domain/catalogue";
import { quoteStyle, type StyleQuote, type StyleSelection } from "@/domain/pricing";
import { fail, ok, type Result } from "@/domain/result";
import { assessHomeService, normalisePostcode, type HomeServiceAssessment } from "@/domain/travel";
import { findService } from "../catalogue";
import { drivingRoute } from "../integrations/distance";
import { getBusiness } from "../settings";

export type LocationChoice = { type: "studio" } | { type: "home"; postcode: string };

export interface AppointmentPlan {
  service: Service;
  quote: StyleQuote;
  home: HomeServiceAssessment | null;
  shape: AppointmentShape;
}

/** Checks a postcode for home service: zone, distance and fee. */
export async function checkHomeService(postcode: string, servicePence?: number) {
  const { settings, zones } = await getBusiness();
  const normalised = normalisePostcode(postcode);
  if (!normalised) return fail("invalid_postcode", "Please enter a valid UK postcode.");

  const route = await drivingRoute(settings.studioPostcode, normalised);
  if (!route) return fail("invalid_postcode", "We couldn't find that postcode.");

  return assessHomeService({
    postcode: normalised,
    route,
    zones,
    rules: { maxRadiusMiles: settings.maxRadiusMiles, minSpendPence: settings.homeMinSpendPence },
    servicePence,
  });
}

/**
 * The single place where a style choice and a location become a priced, timed appointment.
 * Used for live availability, booking creation and server-side re-validation.
 */
export async function planAppointment(selection: StyleSelection, location: LocationChoice): Promise<Result<AppointmentPlan>> {
  const service = await findService(selection.serviceId);
  if (!service) return fail("unknown_service", "That service is no longer available.");

  const quoted = quoteStyle(service, selection);
  if (!quoted.ok) return quoted;

  let home: HomeServiceAssessment | null = null;
  if (location.type === "home") {
    const checked = await checkHomeService(location.postcode, quoted.value.pricePence);
    if (!checked.ok) return checked;
    home = checked.value;
  }

  return ok({
    service,
    quote: quoted.value,
    home,
    shape: { durationMin: quoted.value.durationMin, travelMin: home?.oneWayMinutes ?? 0 },
  });
}
