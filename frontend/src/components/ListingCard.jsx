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
    <div className="overflow-hidden rounded-2xl border border-line bg-white sm:rounded-card">
      <Skeleton className="h-32 w-full rounded-none sm:h-44 md:h-48" />
      <div className="space-y-2 p-3 sm:space-y-3 sm:p-5">
        <Skeleton className="h-5 w-16 sm:h-6 sm:w-24" />
        <Skeleton className="h-4 w-3/4 sm:h-5" />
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
      className="group block overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition hover:shadow-soft sm:rounded-card"
    >
      <div className="relative">
        {listing.image_url ? (
          <img
            src={optimizedImage(listing.image_url)}
            alt={listing.title}
            loading="lazy"
            decoding="async"
            className={`h-32 w-full object-cover sm:h-44 md:h-48 ${sold ? "opacity-60" : ""}`}
          />
        ) : (
          <div className="flex h-32 items-center justify-center bg-brand-50 text-brand-500 sm:h-44 md:h-48">
            <PackageSearch size={32} />
          </div>
        )}

        {(sold || listing.lent_out) && (
          <span className="absolute left-2 top-2 sm:left-3 sm:top-3">
            <Badge status="sold">{sold ? "Sold" : "Lent out"}</Badge>
          </span>
        )}

        {mine && (
          <span className="absolute right-2 top-2 rounded-full bg-ink px-2.5 py-1 text-[11px] font-semibold text-white sm:right-3 sm:top-3">
            Yours
          </span>
        )}
      </div>

      <div className="p-3 sm:p-5">
        <p className="text-base font-extrabold tracking-tight text-brand-600 sm:text-xl">
          {listing.kind === "lend" ? "To borrow" : formatPrice(listing.price)}
        </p>
        <h3 className="mt-0.5 line-clamp-2 text-sm font-bold leading-snug tracking-tight sm:mt-1 sm:text-lg">
          {listing.title}
        </h3>

        <div className="mt-1.5 flex flex-col gap-0.5 text-xs text-muted sm:mt-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:text-sm">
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