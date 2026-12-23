import { Link } from "react-router-dom";
import { MapPin, PackageSearch } from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { optimizedImage } from "../lib/images";
import Badge from "./ui/Badge";
import Skeleton from "./ui/Skeleton";

/** Loading placeholder with the same footprint as ItemCard. */
export function ItemCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white sm:rounded-card">
      <Skeleton className="h-32 w-full rounded-none sm:h-44 md:h-52" />
      <div className="space-y-2 p-3 sm:space-y-3 sm:p-5">
        <Skeleton className="h-5 w-16 sm:w-24" />
        <Skeleton className="h-5 w-3/4 sm:h-6" />
        <Skeleton className="h-4 w-full" />
      </div>
    </div>
  );
}

function ItemCard({ item }) {
  const { userId } = useAuth();
  const mine = !!userId && item.created_by === userId;

  return (
    <Link
      to={`/items/${item.id}`}
      className="group block overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition hover:shadow-soft sm:rounded-card"
    >
      {item.image_url ? (
        <img
          src={optimizedImage(item.image_url)}
          alt={item.title}
          loading="lazy"
          decoding="async"
          className="h-32 w-full object-cover sm:h-44 md:h-52"
        />
      ) : (
        <div className="flex h-32 items-center justify-center bg-brand-50 text-brand-500 sm:h-44 md:h-52">
          <PackageSearch size={32} />
        </div>
      )}

      <div className="p-3 sm:p-5">
        <div className="mb-2 flex flex-col items-start gap-1.5 sm:mb-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <span className="flex items-center gap-2">
            <Badge status={item.status} />
            {mine && (
              <span className="rounded-full bg-ink px-2.5 py-1 text-[11px] font-semibold text-white">
                Yours
              </span>
            )}
          </span>

          <span className="flex min-w-0 max-w-full items-center gap-1 text-xs text-muted sm:text-sm">
            <MapPin size={14} className="shrink-0" />
            <span className="truncate">{item.location}</span>
          </span>
        </div>

        <h3 className="line-clamp-2 text-sm font-bold leading-snug tracking-tight sm:text-lg">
          {item.title}
        </h3>

        <p className="mt-1 line-clamp-2 text-xs text-muted sm:text-sm">
          {item.description}
        </p>
      </div>
    </Link>
  );
}

export default ItemCard;