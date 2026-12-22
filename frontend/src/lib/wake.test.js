import { describe, expect, it } from "vitest";

import { safeReturnPath, wakeUrl } from "./wake";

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
  ])("falls back to the browse page for %j", (value) => {
    expect(safeReturnPath(value)).toBe("/browse");
  });
});

describe("wakeUrl", () => {
  it("asks the API to send the visitor back to the same page", () => {
    expect(
      wakeUrl("https://api.example.com", "https://site.pages.dev", "/browse?location=EOE")
    ).toBe(
      "https://api.example.com/wake?return=https%3A%2F%2Fsite.pages.dev%2Fbrowse%3Flocation%3DEOE"
    );
  });
});