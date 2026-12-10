const styles = {
  lost: "bg-lost/10 text-lost",
  found: "bg-found/10 text-found",
  resolved: "bg-gray-100 text-muted",
  pending: "bg-amber-100 text-amber-700",
  approved: "bg-found/10 text-found",
  rejected: "bg-lost/10 text-lost",
  active: "bg-found/10 text-found",
  sold: "bg-gray-100 text-muted",
};

function Badge({ status, children }) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-xs font-semibold capitalize ${
        styles[status] ?? styles.resolved
      }`}
    >
      {children ?? status}
    </span>
  );
}

export default Badge;
