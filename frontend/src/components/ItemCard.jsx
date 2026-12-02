import { Link } from "react-router-dom";
import { MapPin, PackageSearch } from "lucide-react";

import Badge from "./ui/Badge";
import Skeleton from "./ui/Skeleton";

/** Loading placeholder with the same footprint as ItemCard. */
export function ItemCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-card border border-line bg-white">
      <Skeleton className="h-52 w-full rounded-none" />
      <div className="space-y-3 p-5">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-4 w-full" />
      </div>
    </div>
  );
}

function ItemCard({ item }) {
  return (
    <Link
      to={`/items/${item.id}`}
      className="group block overflow-hidden rounded-card border border-line bg-white shadow-sm transition hover:shadow-soft"
    >
      {item.image_url ? (
        <img
          src={item.image_url}
          alt={item.title}
          loading="lazy"
          className="h-52 w-full object-cover"
        />
      ) : (
        <div className="flex h-52 items-center justify-center bg-brand-50 text-brand-500">
          <PackageSearch size={40} />
        </div>
      )}

      <div className="p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <Badge status={item.status} />

          <span className="flex min-w-0 items-center gap-1 text-sm text-muted">
            <MapPin size={14} className="shrink-0" />
            <span className="truncate">{item.location}</span>
          </span>
        </div>

        <h3 className="text-lg font-bold tracking-tight">{item.title}</h3>

        <p className="mt-1 line-clamp-2 text-sm text-muted">
          {item.description}
        </p>
      </div>
    </Link>
  );
}

export default ItemCard;
