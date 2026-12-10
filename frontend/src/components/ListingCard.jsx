import { Link } from "react-router-dom";
import { MapPin, PackageSearch } from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { conditionLabel, formatPrice } from "../lib/format";
import { optimizedImage } from "../lib/images";
import Badge from "./ui/Badge";
import Skeleton from "./ui/Skeleton";

/** Loading placeholder with the same footprint as ListingCard. */
export function ListingCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-card border border-line bg-white">
      <Skeleton className="h-48 w-full rounded-none" />
      <div className="space-y-3 p-5">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-full" />
      </div>
    </div>
  );
}

function ListingCard({ listing }) {
  const { userId } = useAuth();
  const mine = !!userId && listing.seller_id === userId;
  const sold = listing.status === "sold";

  return (
    <Link
      to={`/marketplace/${listing.id}`}
      className="group block overflow-hidden rounded-card border border-line bg-white shadow-sm transition hover:shadow-soft"
    >
      <div className="relative">
        {listing.image_url ? (
          <img
            src={optimizedImage(listing.image_url)}
            alt={listing.title}
            loading="lazy"
            decoding="async"
            className={`h-48 w-full object-cover ${sold ? "opacity-60" : ""}`}
          />
        ) : (
          <div className="flex h-48 items-center justify-center bg-brand-50 text-brand-500">
            <PackageSearch size={40} />
          </div>
        )}

        {sold && (
          <span className="absolute left-3 top-3">
            <Badge status="sold">Sold</Badge>
          </span>
        )}

        {mine && (
          <span className="absolute right-3 top-3 rounded-full bg-ink px-2.5 py-1 text-[11px] font-semibold text-white">
            Yours
          </span>
        )}
      </div>

      <div className="p-5">
        <p className="text-xl font-extrabold tracking-tight text-brand-600">
          {formatPrice(listing.price)}
        </p>
        <h3 className="mt-1 truncate text-lg font-bold tracking-tight">
          {listing.title}
        </h3>

        <div className="mt-2 flex items-center justify-between gap-3 text-sm text-muted">
          <span>{conditionLabel(listing.condition)}</span>
          <span className="flex min-w-0 items-center gap-1">
            <MapPin size={14} className="shrink-0" />
            <span className="truncate">{listing.location}</span>
          </span>
        </div>
      </div>
    </Link>
  );
}

export default ListingCard;