import { describe, expect, it } from "vitest";

import { optimizedImage } from "./images";

const original =
  "https://res.cloudinary.com/demo/image/upload/v1/uom-lost-found/abc.jpg";

describe("optimizedImage", () => {
  it("asks Cloudinary for a smaller, optimised version", () => {
    expect(optimizedImage(original, 400)).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_400/v1/uom-lost-found/abc.jpg"
    );
  });

  it("uses a sensible default width", () => {
    expect(optimizedImage(original)).toContain("w_600");
  });

  it("leaves other image addresses alone", () => {
    expect(optimizedImage("https://example.com/wallet.jpg")).toBe(
      "https://example.com/wallet.jpg"
    );
  });

  it("passes through a missing image", () => {
    expect(optimizedImage(null)).toBeNull();
    expect(optimizedImage("")).toBe("");
  });
});