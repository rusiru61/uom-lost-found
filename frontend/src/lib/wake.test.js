import { describe, expect, it } from "vitest";

import { estimateProgress, safeReturnPath } from "./wake";

describe("safeReturnPath", () => {
  it.each(["/browse", "/items/abc?tab=1", "/marketplace"])("keeps %s", (path) => {
    expect(safeReturnPath(path)).toBe(path);
  });

  it.each([
    null,
    "",
    "browse",
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/wake",
    "/wake?return=%2Fbrowse",
  ])("falls back to the home page for %j", (value) => {
    expect(safeReturnPath(value)).toBe("/");
  });
});

describe("estimateProgress", () => {
  it("starts at zero", () => {
    expect(estimateProgress(0)).toBe(0);
    expect(estimateProgress(-500)).toBe(0);
  });

  it("keeps climbing while time passes", () => {
    expect(estimateProgress(10000)).toBeLessThan(estimateProgress(30000));
    expect(estimateProgress(30000)).toBeLessThan(estimateProgress(60000));
  });

  it("never claims to be finished", () => {
    expect(estimateProgress(10 * 60 * 1000)).toBeLessThan(90);
  });

  it("is well on its way after about a minute", () => {
    const afterAMinute = estimateProgress(60000);

    expect(afterAMinute).toBeGreaterThan(70);
    expect(afterAMinute).toBeLessThan(85);
  });
});