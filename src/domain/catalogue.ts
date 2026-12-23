import type { Pence } from "./money";

/**
 * How a service is priced:
 * - sized:  size + length (+ extras); valid size/length pairs are listed as variants
 * - count:  one "count" option, e.g. number of cornrows (+ extras)
 * - from:   a starting price the owner confirms before the deposit is taken
 * - custom: no price at all; the client sends an enquiry instead of booking
 */
export type PricingType = "sized" | "count" | "from" | "custom";

export type OptionKind = "size" | "length" | "count" | "extra";

export interface ServiceOption {
  id: string;
  kind: OptionKind;
  label: string;
  description: string | null;
  pricePence: Pence;
  durationMin: number;
  hairPacks: number;
  /** Extras sharing a group are mutually exclusive (e.g. curled ends vs boho). */
  groupKey: string | null;
}

/** A bookable size + length pair, carrying the duration and hair needed for that combination. */
export interface ServiceVariant {
  sizeOptionId: string;
  lengthOptionId: string;
  durationMin: number;
  hairPacks: number;
}

export interface Service {
  id: string;
  slug: string;
  categoryId: string;
  name: string;
  description: string | null;
  photoUrl: string | null;
  pricingType: PricingType;
  basePricePence: Pence;
  baseDurationMin: number;
  hairAdvice: string | null;
  options: ServiceOption[];
  variants: ServiceVariant[];
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  photoUrl: string | null;
  services: Service[];
}

export const optionsOfKind = (service: Service, kind: OptionKind) =>
  service.options.filter((o) => o.kind === kind);

export const isPriceFinal = (pricingType: PricingType) =>
  pricingType === "sized" || pricingType === "count";

/** Length options that form a valid variant with the given size. */
export function lengthsForSize(service: Service, sizeOptionId: string): ServiceOption[] {
  const allowed = new Set(
    service.variants.filter((v) => v.sizeOptionId === sizeOptionId).map((v) => v.lengthOptionId),
  );
  return optionsOfKind(service, "length").filter((o) => allowed.has(o.id));
}

export function findVariant(service: Service, sizeOptionId: string, lengthOptionId: string) {
  return service.variants.find(
    (v) => v.sizeOptionId === sizeOptionId && v.lengthOptionId === lengthOptionId,
  );
}

/** The lowest price a client could pay, shown as "from £X". */
export function startingPrice(service: Service): Pence {
  const byId = new Map(service.options.map((o) => [o.id, o]));
  const candidates = (() => {
    switch (service.pricingType) {
      case "sized":
        return service.variants.map(
          (v) =>
            (byId.get(v.sizeOptionId)?.pricePence ?? 0) +
            (byId.get(v.lengthOptionId)?.pricePence ?? 0),
        );
      case "count":
        return optionsOfKind(service, "count").map((o) => o.pricePence);
      default:
        return [0];
    }
  })();
  return service.basePricePence + (candidates.length ? Math.min(...candidates) : 0);
}

/** Every appointment length a client could book for this style, before extras, in minutes. */
function durations(service: Service): number[] {
  const byId = new Map(service.options.map((o) => [o.id, o]));
  const variable = (() => {
    switch (service.pricingType) {
      case "sized":
        return service.variants.map((v) => v.durationMin + (byId.get(v.sizeOptionId)?.durationMin ?? 0) + (byId.get(v.lengthOptionId)?.durationMin ?? 0));
      case "count":
        return optionsOfKind(service, "count").map((o) => o.durationMin);
      default:
        return [];
    }
  })();
  return (variable.length ? variable : [0]).map((d) => service.baseDurationMin + d);
}

/** The shortest appointment a client could book for this style, in minutes. */
export const shortestDuration = (service: Service) => Math.min(...durations(service));

/** The shortest and longest appointment for this style, in minutes (before extras). */
export function durationRange(service: Service): [number, number] {
  const all = durations(service);
  return [Math.min(...all), Math.max(...all)];
}

/** A typical appointment length across the styles: the median of their shortest durations. */
export function typicalDuration(services: Service[]): number {
  const sorted = services.map(shortestDuration).filter((d) => d > 0).sort((a, b) => a - b);
  return sorted.length ? sorted[Math.floor((sorted.length - 1) / 2)] : 60;
}
