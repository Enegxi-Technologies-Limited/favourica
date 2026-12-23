import { describe, expect, it } from "vitest";
import { latestPhotoByStyle, proofByStyle, publicName, ratingSummary } from "./reviews";

describe("ratingSummary", () => {
  it("averages to one decimal place", () => {
    expect(ratingSummary([5, 5, 4])).toEqual({ average: 4.7, count: 3 });
  });

  it("is empty without reviews", () => {
    expect(ratingSummary([])).toBeNull();
  });
});

describe("publicName", () => {
  it("keeps the first name and the last initial", () => {
    expect(publicName("Amara Test")).toBe("Amara T.");
    expect(publicName("  Mary Jane okafor ")).toBe("Mary O.");
    expect(publicName("Charls")).toBe("Charls");
  });
});

describe("latestPhotoByStyle", () => {
  it("keeps the newest photo of each style and skips reviews without one", () => {
    const photos = latestPhotoByStyle([
      { serviceId: "knotless", photoUrl: null },
      { serviceId: "knotless", photoUrl: "/media/new" },
      { serviceId: "knotless", photoUrl: "/media/old" },
      { serviceId: null, photoUrl: "/media/untagged" },
    ]);
    expect([...photos]).toEqual([["knotless", "/media/new"]]);
  });
});

describe("proofByStyle", () => {
  it("rates each style and quotes its newest review", () => {
    const proof = proofByStyle([
      { id: "a", rating: 5, styleId: "knotless" },
      { id: "b", rating: 4, styleId: "knotless" },
      { id: "c", rating: 5, styleId: null },
    ]);
    expect(Object.keys(proof)).toEqual(["knotless"]);
    expect(proof.knotless.summary).toEqual({ average: 4.5, count: 2 });
    expect(proof.knotless.latest.id).toBe("a");
  });
});
