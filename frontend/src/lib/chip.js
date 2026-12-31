/** Classes for a pill that switches between views. */
export function chip(active) {
  return `rounded-full px-4 py-2 text-sm font-semibold transition ${
    active
      ? "bg-ink text-white"
      : "border border-line bg-white text-muted hover:text-ink"
  }`;
}