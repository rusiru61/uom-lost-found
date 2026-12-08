import { describe, expect, it } from "vitest";

import { getErrorMessage } from "./errors";

const apiError = (detail) => ({ response: { data: { detail } } });

describe("getErrorMessage", () => {
  it("returns a plain error message as it is", () => {
    expect(getErrorMessage(apiError("Cannot claim your own item"))).toBe(
      "Cannot claim your own item"
    );
  });

  it("returns the first message of a validation error list", () => {
    expect(getErrorMessage(apiError([{ msg: "Field required" }]))).toBe(
      "Field required"
    );
  });

  it("removes the technical 'Value error' prefix", () => {
    expect(
      getErrorMessage(apiError([{ msg: "Value error, Enter a valid phone number" }]))
    ).toBe("Enter a valid phone number");
  });

  it("falls back when the server sent nothing useful", () => {
    expect(getErrorMessage({}, "Custom fallback")).toBe("Custom fallback");
    expect(getErrorMessage(new Error("network down"))).toBe(
      "Something went wrong. Try again."
    );
  });
});