import { afterEach, describe, expect, it, vi } from "vitest";

import { daysAgoISO, todayISO } from "./dates";

afterEach(() => {
  vi.useRealTimers();
});

function pretendItIs(date) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(date);
}

describe("dates", () => {
  it("uses the local calendar day, even late in the evening", () => {
    pretendItIs(new Date(2026, 0, 5, 23, 45));

    expect(todayISO()).toBe("2026-01-05");
  });

  it("counts zero days ago as today", () => {
    pretendItIs(new Date(2026, 0, 5, 12, 0));

    expect(daysAgoISO(0)).toBe("2026-01-05");
  });

  it("counts back across month and year boundaries", () => {
    pretendItIs(new Date(2026, 0, 5, 12, 0));

    expect(daysAgoISO(7)).toBe("2025-12-29");
    expect(daysAgoISO(30)).toBe("2025-12-06");
  });
});