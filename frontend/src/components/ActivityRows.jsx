import { Link } from "react-router-dom";
import { MapPin, PackageSearch } from "lucide-react";

import Badge from "./ui/Badge";
import { optimizedImage } from "../lib/images";
import { conditionLabel, formatPrice } from "../lib/format";

const rowClass =
  "flex items-center gap-3 rounded-2xl border border-line bg-white p-3 transition hover:shadow-soft";

export function Thumb({ url }) {
  return url ? (
    <img src={optimizedImage(url, 160)} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
  ) : (
    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
      <PackageSearch size={22} />
    </span>
  );
}

export function MyItemRow({ item }) {
  return (
    <Link to={`/items/${item.id}`} className={rowClass}>
      <Thumb url={item.image_url} />

      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{item.title}</span>
        <span className="mt-0.5 flex items-center gap-2 text-xs text-muted">
          <Badge status={item.status} />
          {item.hidden && <Badge status="pending">Hidden</Badge>}
          <span className="flex items-center gap-1">
            <MapPin size={12} />
            {item.location}
          </span>
        </span>
      </span>

      {item.pending_claims > 0 && (
        <span className="shrink-0 rounded-full border border-amber-400 bg-white px-3 py-1 text-xs font-semibold text-amber-700">
          {item.pending_claims} to review
        </span>
      )}
    </Link>
  );
}

export function MyClaimRow({ claim }) {
  const body = (
    <>
      <Thumb url={claim.item?.image_url} />

      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">
          {claim.item ? claim.item.title : "This item was removed"}
        </span>
        <span className="mt-0.5 line-clamp-1 text-xs text-muted">
          Your proof: {claim.proof}
        </span>
      </span>

      <Badge status={claim.status} />
    </>
  );

  return claim.item ? (
    <Link to={`/items/${claim.item.id}`} className={rowClass}>
      {body}
    </Link>
  ) : (
    <div className={rowClass}>{body}</div>
  );
}

export function MyListingRow({ listing }) {
  const sold = listing.status === "sold";

  return (
    <Link to={`/marketplace/${listing.id}`} className={rowClass}>
      <Thumb url={listing.image_url} />

      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{listing.title}</span>
        <span className="mt-0.5 block text-xs text-muted">
          {listing.kind === "lend" ? "To borrow" : formatPrice(listing.price)} ·{" "}
          {conditionLabel(listing.condition)}
        </span>
      </span>

      {listing.hidden && <Badge status="pending">Hidden</Badge>}
      <Badge status={sold ? "sold" : "active"}>{sold ? "Sold" : "Available"}</Badge>
    </Link>
  );
}

export function AlertRow({ alert }) {
  const { item, search_label: label, unread } = alert;

  const body = (
    <>
      <Thumb url={item?.image_url} />

      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">
          {item ? item.title : "This item was removed"}
        </span>
        <span className="mt-0.5 flex items-center gap-2 text-xs text-muted">
          {item && <Badge status={item.status} />}
          <span className="truncate">Matched: {label}</span>
        </span>
      </span>

      {unread && (
        <span className="shrink-0 rounded-full border border-brand-500 bg-white px-3 py-1 text-xs font-semibold text-brand-600">
          New
        </span>
      )}
    </>
  );

  return item ? (
    <Link to={`/items/${item.id}`} className={rowClass}>
      {body}
    </Link>
  ) : (
    <div className={rowClass}>{body}</div>
  );
}