const styles = {
  lost: "bg-lost/10 text-lost",
  found: "bg-found/10 text-found",
  resolved: "bg-gray-100 text-muted",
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
