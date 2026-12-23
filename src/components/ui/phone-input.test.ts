import { describe, expect, it } from "vitest";
import { phoneFromE164, phoneToE164 } from "./phone-input";

describe("phoneFromE164", () => {
  it("turns a stored number back into its country and local digits", () => {
    expect(phoneFromE164("+447400123456")).toEqual({ country: "GB", number: "07400 123456" });
    expect(phoneFromE164("+353851234567")).toMatchObject({ country: "IE" });
  });

  it("round-trips to the same stored number", () => {
    for (const e164 of ["+447400123456", "+353851234567", "+2348031234567"]) expect(phoneToE164(phoneFromE164(e164))).toBe(e164);
  });
});
