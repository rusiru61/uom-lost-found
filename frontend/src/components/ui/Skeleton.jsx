/** Grey pulsing placeholder. Size it with className, e.g. "h-6 w-32". */
function Skeleton({ className = "" }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-xl bg-black/5 ${className}`}
    />
  );
}

export default Skeleton;
