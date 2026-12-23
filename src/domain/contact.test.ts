import { describe, expect, it } from "vitest";
import { describeWeeklyHours } from "./availability";
import { formatPhone, normaliseEmail, normaliseInstagram, normalisePhone } from "./contact";

describe("normalisePhone", () => {
  it.each([
    ["07400 123456", "+447400123456"],
    ["+44 7400 123456", "+447400123456"],
    ["0044 7400 123456", "+447400123456"],
    ["01332 123456", "+441332123456"],
    ["+33 6 12 34 56 78", "+33612345678"],
  ])("normalises %s as a UK default", (input, expected) => expect(normalisePhone(input)).toBe(expected));

  it("reads national numbers in the chosen country", () => {
    expect(normalisePhone("0803 123 4567", "NG")).toBe("+2348031234567");
    expect(normalisePhone("085 123 4567", "IE")).toBe("+353851234567");
  });

  it("keeps a typed + code over the chosen country", () => expect(normalisePhone("+44 7400 123456", "NG")).toBe("+447400123456"));

  it.each(["12345", "07700 9001", "phone", ""])("rejects %s", (input) => expect(normalisePhone(input)).toBeNull());
});

describe("formatPhone", () => {
  it("formats stored numbers for display", () => expect(formatPhone("+447400123456")).toBe("+44 7400 123456"));
});

describe("contact helpers", () => {
  it("lower-cases emails", () => expect(normaliseEmail("  Amara@Example.COM ")).toBe("amara@example.com"));
  it("strips Instagram prefixes", () => {
    expect(normaliseInstagram("@amara")).toBe("amara");
    expect(normaliseInstagram("https://www.instagram.com/amara/")).toBe("amara");
  });
});

describe("describeWeeklyHours", () => {
  it("groups consecutive days with the same hours", () => {
    const hours = [2, 3, 4, 5, 6].map((weekday) => ({ weekday, openMinute: 540, closeMinute: 1140 }));
    expect(describeWeeklyHours(hours)).toEqual(["Mon Closed", "Tue–Sat 9am–7pm", "Sun Closed"]);
  });

  it("shows minutes when not on the hour", () => {
    expect(describeWeeklyHours([{ weekday: 1, openMinute: 570, closeMinute: 1050 }])[0]).toBe("Mon 9:30am–5:30pm");
  });
});
