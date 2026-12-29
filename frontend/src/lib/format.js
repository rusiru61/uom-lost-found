import { CONDITIONS } from "./constants";

export function formatDateTime(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** Digits-only international number for wa.me links (assumes Sri Lanka for local numbers). */
export function toWhatsAppNumber(phone) {
  const digits = phone.replace(/\D/g, "");
  if (phone.trim().startsWith("+")) return digits;
  if (digits.startsWith("0")) return `94${digits.slice(1)}`;
  return digits;
}

/** Price in rupees; 0 means free. */
export function formatPrice(price) {
  return price === 0 ? "Free" : `Rs ${price.toLocaleString("en-US")}`;
}

export function conditionLabel(value) {
  return CONDITIONS.find((c) => c.value === value)?.label ?? value;
}

export function formatDate(value) {
  if (!value) return "";
  // A plain date has no time zone; reading it as local time keeps it on the right day
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Up to two letters for an avatar: "Nimal Perera" becomes "NP". */
export function initials(name) {
  const letters = (name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase());

  return letters.join("") || "?";
}