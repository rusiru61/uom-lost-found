/** Where to send people after the server wakes. Only paths inside this app are allowed. */
export function safeReturnPath(value) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/";
  }

  // Coming back to the wake page itself would loop
  if (value === "/wake" || value.startsWith("/wake?") || value.startsWith("/wake/")) {
    return "/";
  }

  return value;
}

/**
 * A made-up progress figure for a wake-up that usually takes about a minute.
 * It climbs quickly at first, slows down, and never passes 90, so it can't claim
 * to be finished before the server really answers.
 */
export function estimateProgress(elapsedMs) {
  if (elapsedMs <= 0) return 0;
  return 90 * (1 - Math.exp(-elapsedMs / 30000));
}