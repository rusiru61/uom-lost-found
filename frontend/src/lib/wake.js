/** Where to send people after waking the server. Only paths inside this app are allowed. */
export function safeReturnPath(value) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/browse";
  }

  // Coming back to the wake page itself would loop
  if (value === "/wake" || value.startsWith("/wake?") || value.startsWith("/wake/")) {
    return "/browse";
  }

  return value;
}

/** The API address that wakes the server, then redirects the visitor back to us. */
export function wakeUrl(apiBase, origin, returnPath) {
  return `${apiBase}/wake?return=${encodeURIComponent(`${origin}${returnPath}`)}`;
}

/** Leave the app for another address. Kept separate so tests can replace it. */
export function visit(url) {
  window.location.assign(url);
}