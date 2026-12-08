import { describe, expect, it } from "vitest";

import { formatDateTime, toWhatsAppNumber } from "./format";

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