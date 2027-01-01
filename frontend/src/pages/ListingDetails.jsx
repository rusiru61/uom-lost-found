import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  MapPin,
  PackageSearch,
  Tag,
  User,
} from "lucide-react";

import { getListing } from "../api/listings";
import { reportListing } from "../api/reports";
import ListingOwnerActions from "../components/ListingOwnerActions";
import ReportButton from "../components/ReportButton";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import EmptyState, { ErrorState } from "../components/ui/EmptyState";
import Skeleton from "../components/ui/Skeleton";
import { useAuth } from "../context/AuthContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { conditionLabel, formatDate, formatPrice } from "../lib/format";
import { optimizedImage } from "../lib/images";
import ContactSeller from "../components/ContactSeller";
import HiddenNotice from "../components/HiddenNotice";
import LoanPanel from "../components/LoanPanel";

function DetailRow({ icon: Icon, children }) {
  return (
    <li className="flex items-center gap-3 text-sm">
      <Icon size={18} className="shrink-0 text-brand-500" />
      <span>{children}</span>
    </li>
  );
}

function ListingDetails() {
  const { listingId } = useParams();
  const { userId, isAuthenticated } = useAuth();

  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState(null); // null | "notfound" | "error"
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setFailure(null);
      try {
        const data = await getListing(listingId);
        if (!cancelled) setListing(data);
      } catch (err) {
        const code = err.response?.status;
        if (!cancelled) {
          setFailure([400, 404, 422].includes(code) ? "notfound" : "error");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [listingId, reloadKey]);

  useDocumentTitle(listing?.title ?? "Listing");

  // Refetch quietly, without showing the loading skeleton
  async function refresh() {
    try {
      setListing(await getListing(listingId));
    } catch {
      // keep showing the current data
    }
  }

  if (loading) {
    return (
      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <Skeleton className="h-80 rounded-card" />
        <div className="space-y-4 rounded-card border border-line bg-white p-8">
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    );
  }

  if (failure === "notfound") {
    return (
      <EmptyState
        icon={PackageSearch}
        title="Listing not found"
        text="It may have been removed, or the link is wrong."
        action={<Button to="/marketplace">Browse the marketplace</Button>}
      />
    );
  }

  if (failure === "error") {
    return <ErrorState onRetry={() => setReloadKey((k) => k + 1)} />;
  }

  const isOwner = !!userId && listing.seller_id === userId;
  const sold = listing.status === "sold";
  const lend = listing.kind === "lend";

  return (
    <div className="space-y-6">
      <Link
        to="/marketplace"
        className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink"
      >
        <ArrowLeft size={16} />
        Back to the marketplace
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="overflow-hidden rounded-card border border-line bg-white">
          {listing.image_url ? (
            <img
              src={optimizedImage(listing.image_url, 1000)}
              alt={listing.title}
              className="h-72 w-full object-cover lg:h-full lg:min-h-[420px]"
            />
          ) : (
            <div className="flex h-72 items-center justify-center bg-brand-50 text-brand-500 lg:h-full lg:min-h-[420px]">
              <PackageSearch size={56} />
            </div>
          )}
        </div>

        <div className="rounded-card border border-line bg-white p-6 md:p-8">
          {listing.hidden && <HiddenNotice />}
          <Badge status={sold || listing.lent_out ? "sold" : "active"}>
            {sold ? "Sold" : listing.lent_out ? "Lent out" : "Available"}
          </Badge>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight md:text-4xl">
            {listing.title}
          </h1>

          <p className="mt-2 text-3xl font-extrabold tracking-tight text-brand-600">
            {lend ? "Free to borrow" : formatPrice(listing.price)}
          </p>

          <ul className="mt-5 space-y-3">
            <DetailRow icon={Tag}>
              {listing.category} · {conditionLabel(listing.condition)}
            </DetailRow>
            <DetailRow icon={MapPin}>Pickup: {listing.location}</DetailRow>
            <DetailRow icon={User}>
              {lend ? "Lent by" : "Sold by"} {listing.seller_name ?? "a student"}
            </DetailRow>
            <DetailRow icon={CalendarDays}>
              Posted {formatDate(listing.created_at)}
            </DetailRow>
          </ul>

          <p className="mt-6 whitespace-pre-line text-sm leading-relaxed text-muted">
            {listing.description}
          </p>

          {isAuthenticated && !isOwner && (
            <div className="mt-6 border-t border-line pt-4">
              <ReportButton
                label="Report this listing"
                send={(payload) => reportListing(listingId, payload)}
              />
            </div>
          )}
        </div>
      </div>

      {lend && (
        <LoanPanel
          key={`loans-${listingId}`}
          listing={listing}
          isOwner={isOwner}
          onChanged={refresh}
        />
      )}
      {!isOwner && <ContactSeller key={listingId} listing={listing} />}
      {isOwner && <ListingOwnerActions listing={listing} onChanged={refresh} />}
    </div>
  );
}

export default ListingDetails;