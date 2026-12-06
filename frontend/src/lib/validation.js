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