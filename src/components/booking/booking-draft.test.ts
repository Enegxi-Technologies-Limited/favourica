import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Category } from "@/domain/catalogue";
import { clearDraft, loadDraft, saveDraft } from "./booking-draft";
import type { FlowState } from "./use-booking-flow";

const catalogue = [
  {
    id: "cat",
    services: [{ id: "knotless", categoryId: "cat", options: [{ id: "medium" }, { id: "waist" }] }],
  },
] as unknown as Category[];

const NOW = Date.parse("2026-12-22T10:00:00Z");

const state: FlowState = {
  step: "details",
  categoryId: "cat",
  serviceId: "knotless",
  optionIds: ["medium", "waist"],
  hairChecks: { shorter: true, noHairIncluded: true },
  location: { type: "studio" },
  startAt: "2026-12-29T09:00:00Z",
  timeTaken: false,
  payInFull: true,
  details: { name: "Ada", email: "ada@example.com", phone: { country: "GB", number: "07400 123456" }, instagram: "", notes: "", smsOptIn: true },
  policyAgreed: true,
};

beforeEach(() => {
  const store = new Map<string, string>();
  vi.stubGlobal("window", {
    sessionStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) },
  });
  vi.useFakeTimers({ now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("booking draft", () => {
  it("resumes where they left off, asking for consent again", () => {
    saveDraft(state);
    expect(loadDraft(catalogue, NOW)).toEqual({ ...state, policyAgreed: false });
  });

  it("keeps nothing before a style is chosen, and nothing once cleared", () => {
    saveDraft({ ...state, serviceId: null });
    expect(loadDraft(catalogue, NOW)).toBeNull();
    saveDraft(state);
    clearDraft();
    expect(loadDraft(catalogue, NOW)).toBeNull();
  });

  it("drops a draft that is hours old", () => {
    saveDraft(state);
    expect(loadDraft(catalogue, NOW + 7 * 60 * 60 * 1000)).toBeNull();
  });

  it("starts fresh when the style is no longer offered, and forgets removed options", () => {
    saveDraft({ ...state, optionIds: ["medium", "gone"] });
    expect(loadDraft(catalogue, NOW)?.optionIds).toEqual(["medium"]);
    saveDraft({ ...state, serviceId: "retired" });
    expect(loadDraft(catalogue, NOW)).toBeNull();
  });

  it("lets go of a time that has already passed", () => {
    saveDraft({ ...state, startAt: "2026-12-22T09:00:00Z" });
    expect(loadDraft(catalogue, NOW)?.startAt).toBeNull();
  });

  it("ignores storage it can't read", () => {
    vi.stubGlobal("window", { sessionStorage: { getItem: () => "{not json" } });
    expect(loadDraft(catalogue, NOW)).toBeNull();
  });
});
