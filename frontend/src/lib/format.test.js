import { describe, expect, it } from "vitest";

import {
  conditionLabel,
  formatDateTime,
  formatPrice,
  toWhatsAppNumber,
  formatDate,
  initials,
} from "./format";

describe("toWhatsAppNumber", () => {
  it.each([
    ["0771234567", "94771234567"],
    ["+94 77 123 4567", "94771234567"],
    ["94771234567", "94771234567"],
  ])("turns %s into %s", (input, expected) => {
    expect(toWhatsAppNumber(input)).toBe(expected);
  });
});

describe("formatDateTime", () => {
  it("returns nothing for missing or invalid dates", () => {
    expect(formatDateTime("")).toBe("");
    expect(formatDateTime(null)).toBe("");
    expect(formatDateTime("not a date")).toBe("");
  });

  it("formats a real date with day, month and time", () => {
    const text = formatDateTime(new Date(2026, 0, 5, 14, 30).toISOString());

    expect(text).toContain("5 Jan");
    expect(text).toContain("14:30");
  });
});

describe("formatPrice", () => {
  it.each([
    [0, "Free"],
    [250, "Rs 250"],
    [1500, "Rs 1,500"],
  ])("shows %i as %s", (price, expected) => {
    expect(formatPrice(price)).toBe(expected);
  });
});

describe("conditionLabel", () => {
  it("turns the stored value into a readable label", () => {
    expect(conditionLabel("like_new")).toBe("Like new");
    expect(conditionLabel("mystery")).toBe("mystery");
  });
});

describe("formatDate", () => {
  it("shows a plain date on the same day in every time zone", () => {
    expect(formatDate("2026-01-05")).toBe("5 Jan 2026");
    expect(formatDate("")).toBe("");
  });
});

describe("initials", () => {
  it("takes the first letters of the first two names", () => {
    expect(initials("Nimal Perera")).toBe("NP");
    expect(initials("kasun")).toBe("K");
    expect(initials("  Amal  de   Silva ")).toBe("AD");
  });

  it("copes with missing names", () => {
    expect(initials("")).toBe("?");
    expect(initials(null)).toBe("?");
  });
});