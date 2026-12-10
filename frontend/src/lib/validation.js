const UNI_DOMAINS = ["uom.lk", "students.mrt.ac.lk", "mrt.ac.lk"];
export const REQUIRE_UNI_EMAIL = import.meta.env.VITE_REQUIRE_UNI_EMAIL === "true";

export const MIN_PASSWORD = 8;

/** Returns an error message, or "" when the email is fine. */
export function validateEmail(email) {
  const value = email.trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return "Enter a valid email address.";
  }
  if (REQUIRE_UNI_EMAIL && !UNI_DOMAINS.some((d) => value.endsWith(`@${d}`))) {
    return "Use your university email address.";
  }
  return "";
}

export function validatePassword(password) {
  if (password.length < MIN_PASSWORD) {
    return `Use at least ${MIN_PASSWORD} characters.`;
  }
  return "";
}

/** Optional field: empty is fine. */
export function validatePhone(value) {
  const cleaned = value.replace(/[\s\-().]/g, "");
  if (!cleaned) return "";
  return /^\+?\d{9,15}$/.test(cleaned)
    ? ""
    : "Enter a valid phone number, like 0771234567.";
}

const MAX_LISTING_PRICE = 1000000;

/** Returns an object of messages keyed by field; empty means the form is fine. */
export function validateListing(form) {
  const errors = {};
  const price = Number(form.price);

  if (!form.title.trim()) errors.title = "Add a short title.";
  if (!form.description.trim()) errors.description = "Describe the item.";
  if (
    form.price === "" ||
    !Number.isInteger(price) ||
    price < 0 ||
    price > MAX_LISTING_PRICE
  ) {
    errors.price = "Enter a whole price between 0 and 1,000,000.";
  }

  return errors;
}