import { describe, expect, it } from "vitest";
import { assessHomeService, matchZone, normalisePostcode, travelFee, type TravelZone } from "./travel";

const zone = (id: string, postcodePrefixes: string[], model: TravelZone["model"] = "comfort"): TravelZone => ({
  id,
  name: id,
  model,
  postcodePrefixes,
  fixedFeePence: 1500,
  callOutPence: 500,
  perMilePence: 60,
});

const zones = [zone("derby", ["DE1", "DE22"]), zone("area", ["DE"]), zone("outer", ["*"], "mileage")];

describe("normalisePostcode", () => {
  it.each([
    ["de221ab", "DE22 1AB"],
    ["  DE1   3AB ", "DE1 3AB"],
    ["B15 2TT", "B15 2TT"],
  ])("normalises %s", (input, expected) => expect(normalisePostcode(input)).toBe(expected));

  it("rejects invalid input", () => expect(normalisePostcode("hello")).toBeNull());
});

describe("matchZone", () => {
  it("prefers an exact outward code", () => expect(matchZone(zones, "DE22 1AB")?.id).toBe("derby"));
  it("does not confuse DE1 with DE13", () => expect(matchZone(zones, "DE13 0AB")?.id).toBe("area"));
  it("falls back to the catch-all", () => expect(matchZone(zones, "B15 2TT")?.id).toBe("outer"));
  it("returns null when nothing matches", () => expect(matchZone([zones[0]], "B15 2TT")).toBeNull());
});

describe("travelFee", () => {
  it("charges the flat fee in a comfort zone", () => expect(travelFee(zones[0], 30)).toBe(1500));
  it("matches the PRD mileage example (£5 + 24 × £0.60 = £19.40)", () => expect(travelFee(zones[2], 12)).toBe(1940));
});

describe("assessHomeService", () => {
  const rules = { maxRadiusMiles: 25, minSpendPence: 5000 };
  const route = { miles: 12, minutes: 25 };

  it("prices a valid request", () => {
    const result = assessHomeService({ postcode: "b152tt", route, zones, rules, servicePence: 7500 });
    expect(result.ok && result.value).toMatchObject({ postcode: "B15 2TT", feePence: 1940, oneWayMinutes: 25 });
  });

  it("refuses beyond the radius", () => {
    const result = assessHomeService({ postcode: "B15 2TT", route: { miles: 40, minutes: 60 }, zones, rules });
    expect(result).toMatchObject({ ok: false, error: "outside_area" });
  });

  it("enforces the minimum spend", () => {
    const result = assessHomeService({ postcode: "DE22 1AB", route, zones, rules, servicePence: 3000 });
    expect(result).toMatchObject({ ok: false, error: "below_min_spend" });
  });
});
