import Skeleton from "./ui/Skeleton";

function RouteFallback() {
  return (
    <div role="status" aria-label="Loading page" className="space-y-4">
      <Skeleton className="h-12 w-64" />
      <Skeleton className="h-72 w-full rounded-card" />
    </div>
  );
}

export default RouteFallback;