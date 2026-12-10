import { afterEach, describe, expect, it, vi } from "vitest";

async function loadValidation({ requireUni }) {
  vi.resetModules();
  vi.stubEnv("VITE_REQUIRE_UNI_EMAIL", requireUni ? "true" : "false");
  return import("./validation");
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("validateEmail", () => {
  it("rejects text that is not an email address", async () => {
    const { validateEmail } = await loadValidation({ requireUni: false });

    expect(validateEmail("not-an-email")).toBe("Enter a valid email address.");
    expect(validateEmail("a@b")).toBe("Enter a valid email address.");
  });

  it("accepts any valid address when university emails aren't required", async () => {
    const { validateEmail } = await loadValidation({ requireUni: false });

    expect(validateEmail("someone@gmail.com")).toBe("");
  });

  it("rejects non-university addresses when they are required", async () => {
    const { validateEmail } = await loadValidation({ requireUni: true });

    expect(validateEmail("someone@gmail.com")).toBe(
      "Use your university email address."
    );
  });

  it("accepts university addresses in any case when they are required", async () => {
    const { validateEmail } = await loadValidation({ requireUni: true });

    expect(validateEmail("a@uom.lk")).toBe("");
    expect(validateEmail("  B@Students.Mrt.ac.lk ")).toBe("");
    expect(validateEmail("c@mrt.ac.lk")).toBe("");
  });
});

describe("validatePassword", () => {
  it("requires the minimum length", async () => {
    const { MIN_PASSWORD, validatePassword } = await loadValidation({
      requireUni: false,
    });

    expect(validatePassword("short")).toBe(
      `Use at least ${MIN_PASSWORD} characters.`
    );
    expect(validatePassword("12345678")).toBe("");
  });
});

describe("validatePhone", () => {
  it("allows an empty number and common formats", async () => {
    const { validatePhone } = await loadValidation({ requireUni: false });

    for (const phone of ["", "0771234567", "077 123-4567", "+94 77 123 4567"]) {
      expect(validatePhone(phone)).toBe("");
    }
  });

  it("rejects things that aren't phone numbers", async () => {
    const { validatePhone } = await loadValidation({ requireUni: false });

    for (const phone of ["abc", "123", "+12"]) {
      expect(validatePhone(phone)).toBe(
        "Enter a valid phone number, like 0771234567."
      );
    }
  });
});

describe("validateListing", () => {
  const complete = {
    title: "Casio fx-991EX",
    description: "Barely used",
    price: "1500",
  };

  it("accepts a complete listing, including a free one", async () => {
    const { validateListing } = await loadValidation({ requireUni: false });

    expect(validateListing(complete)).toEqual({});
    expect(validateListing({ ...complete, price: "0" })).toEqual({});
  });

  it("flags missing text and unusable prices", async () => {
    const { validateListing } = await loadValidation({ requireUni: false });

    expect(Object.keys(validateListing({ ...complete, title: "  ", description: "" }))).toEqual(
      ["title", "description"]
    );

    for (const price of ["", "-5", "12.5", "abc", "1000001"]) {
      expect(validateListing({ ...complete, price }).price).toBe(
        "Enter a whole price between 0 and 1,000,000."
      );
    }
  });
});