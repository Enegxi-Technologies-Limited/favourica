import { describe, expect, it } from "vitest";
import { durationRange, lengthsForSize, shortestDuration, startingPrice, typicalDuration, type Service, type ServiceOption } from "./catalogue";
import { bookingTotals, canPayInFull, dueNowPence, dueOnTheDayPence, quoteStyle, refundableAboveDepositPence } from "./pricing";

const option = (id: string, kind: ServiceOption["kind"], pricePence: number, extra: Partial<ServiceOption> = {}): ServiceOption => ({
  id,
  kind,
  label: id,
  description: null,
  pricePence,
  durationMin: 0,
  hairPacks: 0,
  groupKey: null,
  ...extra,
});

const fulani: Service = {
  id: "fulani",
  slug: "fulani",
  categoryId: "c",
  name: "Fulani braids",
  description: null,
  photoUrl: null,
  pricingType: "sized",
  basePricePence: 0,
  baseDurationMin: 0,
  hairAdvice: null,
  options: [
    option("small", "size", 8000),
    option("large", "size", 6000),
    option("shoulder", "length", 0),
    option("waist", "length", 2000),
    option("lemonade", "length", 3000),
    option("curls", "extra", 0, { groupKey: "finish" }),
    option("boho", "extra", 1000, { groupKey: "finish", durationMin: 30 }),
  ],
  variants: [
    { sizeOptionId: "small", lengthOptionId: "shoulder", durationMin: 300, hairPacks: 4 },
    { sizeOptionId: "small", lengthOptionId: "waist", durationMin: 420, hairPacks: 6 },
    { sizeOptionId: "small", lengthOptionId: "lemonade", durationMin: 360, hairPacks: 5 },
    { sizeOptionId: "large", lengthOptionId: "shoulder", durationMin: 180, hairPacks: 3 },
  ],
};

describe("quoteStyle", () => {
  it("adds size, length and extras and uses the variant's duration and hair", () => {
    const result = quoteStyle(fulani, { serviceId: "fulani", optionIds: ["small", "waist", "boho"] });
    expect(result.ok && result.value).toMatchObject({
      pricePence: 11000,
      durationMin: 450,
      hairPacks: 6,
      priceIsFinal: true,
      summary: "Fulani braids · small · waist · boho",
    });
  });

  it("rejects combinations that have no variant", () => {
    const result = quoteStyle(fulani, { serviceId: "fulani", optionIds: ["large", "waist"] });
    expect(result).toMatchObject({ ok: false, error: "invalid_combination" });
  });

  it("requires both a size and a length", () => {
    expect(quoteStyle(fulani, { serviceId: "fulani", optionIds: ["small"] })).toMatchObject({ ok: false, error: "incomplete" });
  });

  it("rejects two extras from the same group", () => {
    const result = quoteStyle(fulani, { serviceId: "fulani", optionIds: ["small", "waist", "curls", "boho"] });
    expect(result).toMatchObject({ ok: false, error: "invalid_combination" });
  });

  it("rejects unknown option ids", () => {
    expect(quoteStyle(fulani, { serviceId: "fulani", optionIds: ["small", "bum"] })).toMatchObject({ ok: false, error: "invalid_option" });
  });

  it("prices count-based services from the chosen count", () => {
    const cornrows: Service = {
      ...fulani,
      pricingType: "count",
      options: [option("6", "count", 1000, { durationMin: 60 }), option("ext", "extra", 1000, { durationMin: 30, hairPacks: 2 })],
      variants: [],
    };
    const result = quoteStyle(cornrows, { serviceId: "fulani", optionIds: ["6", "ext"] });
    expect(result.ok && result.value).toMatchObject({ pricePence: 2000, durationMin: 90, hairPacks: 2 });
  });

  it("marks 'from' services as not final", () => {
    const retwist: Service = { ...fulani, pricingType: "from", basePricePence: 5000, baseDurationMin: 120, options: [], variants: [] };
    const result = quoteStyle(retwist, { serviceId: "fulani", optionIds: [] });
    expect(result.ok && result.value).toMatchObject({ pricePence: 5000, durationMin: 120, priceIsFinal: false });
  });

  it("refuses custom services", () => {
    const custom: Service = { ...fulani, pricingType: "custom", options: [], variants: [] };
    expect(quoteStyle(custom, { serviceId: "fulani", optionIds: [] })).toMatchObject({ ok: false, error: "not_bookable" });
  });
});

describe("catalogue helpers", () => {
  it("only offers lengths that form a variant with the size", () => {
    expect(lengthsForSize(fulani, "large").map((o) => o.id)).toEqual(["shoulder"]);
  });

  it("computes the 'from' price as the cheapest variant", () => {
    expect(startingPrice(fulani)).toBe(6000);
  });
});

describe("bookingTotals", () => {
  it("deducts the deposit and leaves travel on the balance by default", () => {
    expect(bookingTotals(8500, 1500, { depositPence: 1000, travelFeeInDeposit: false })).toEqual({
      servicePence: 8500,
      travelPence: 1500,
      totalPence: 10000,
      depositPence: 1000,
      balancePence: 9000,
    });
  });

  it("can take the travel fee with the deposit", () => {
    expect(bookingTotals(8500, 1500, { depositPence: 1000, travelFeeInDeposit: true }).depositPence).toBe(2500);
  });

  it("never takes a deposit larger than the total", () => {
    expect(bookingTotals(500, 0, { depositPence: 1000, travelFeeInDeposit: false }).depositPence).toBe(500);
  });
});

describe("shortestDuration and typicalDuration", () => {
  it("takes the quickest size and length a client could pick", () => {
    expect(shortestDuration(fulani)).toBe(Math.min(...fulani.variants.map((v) => v.durationMin)));
    expect(durationRange(fulani)).toEqual([shortestDuration(fulani), Math.max(...fulani.variants.map((v) => v.durationMin))]);
  });

  it("uses the median style, ignoring styles with no set length", () => {
    const quick: Service = { ...fulani, pricingType: "from", baseDurationMin: 60, options: [], variants: [] };
    const custom: Service = { ...fulani, pricingType: "custom", baseDurationMin: 0, options: [], variants: [] };
    expect(typicalDuration([quick, fulani, custom])).toBe(60);
    expect(typicalDuration([])).toBe(60);
  });
});

describe("paying up front", () => {
  const t = { totalPence: 8500, depositPence: 1000 };

  it("takes the deposit now and the rest on the day", () => {
    expect(dueNowPence(t, false)).toBe(1000);
    expect(dueOnTheDayPence(t, false)).toBe(7500);
    expect(refundableAboveDepositPence(t, false)).toBe(0);
  });

  it("takes everything now, leaves nothing for the day, and only ever keeps the deposit", () => {
    expect(dueNowPence(t, true)).toBe(8500);
    expect(dueOnTheDayPence(t, true)).toBe(0);
    expect(refundableAboveDepositPence(t, true)).toBe(7500);
  });

  it("only offers paying in full when the price is more than the deposit", () => {
    expect(canPayInFull(t)).toBe(true);
    expect(canPayInFull({ totalPence: 1000, depositPence: 1000 })).toBe(false);
  });
});
