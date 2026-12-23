const styles = {
  lost: "border-transparent bg-lost/10 text-lost",
  found: "border-transparent bg-found/10 text-found",
  resolved: "border-transparent bg-gray-100 text-muted",
  active: "border-transparent bg-found/10 text-found",
  sold: "border-transparent bg-gray-100 text-muted",
  approved: "border-transparent bg-found/10 text-found",
  rejected: "border-transparent bg-lost/10 text-lost",
  pending: "border-amber-400 bg-white text-amber-700",
};

function Badge({ status, children }) {
  return (
    <span
      className={`inline-block rounded-full border px-3 py-1 text-xs font-semibold capitalize ${
        styles[status] ?? styles.resolved
      }`}
    >
      {children ?? status}
    </span>
  );
}

export default Badge;