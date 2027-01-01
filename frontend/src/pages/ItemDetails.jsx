import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarCheck,
  CalendarDays,
  MapPin,
  PackageSearch,
  Tag,
} from "lucide-react";

import { getItem } from "../api/items";
import ClaimForm from "../components/ClaimForm";
import ClaimReviewPanel from "../components/ClaimReviewPanel";
import CommentSection from "../components/CommentSection";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import EmptyState, { ErrorState } from "../components/ui/EmptyState";
import Skeleton from "../components/ui/Skeleton";
import OwnerActions from "../components/OwnerActions";
import { useAuth } from "../context/AuthContext";
import HandoverCard from "../components/HandoverCard";
import HiddenNotice from "../components/HiddenNotice";
import RenewNotice from "../components/RenewNotice";
import ChatPanel from "../components/ChatPanel";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { optimizedImage } from "../lib/images";
import { reportItem } from "../api/reports";
import ReportButton from "../components/ReportButton";
import { formatDate } from "../lib/format";

function DetailRow({ icon: Icon, children }) {
  return (
    <li className="flex items-center gap-3 text-sm">
      <Icon size={18} className="shrink-0 text-brand-500" />
      <span>{children}</span>
    </li>
  );
}

function ItemDetails() {
  const { itemId } = useParams();
  const { userId, isAuthenticated } = useAuth();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState(null); // null | "notfound" | "error"
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setFailure(null);
      try {
        const data = await getItem(itemId);
        if (!cancelled) setItem(data);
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
  }, [itemId, reloadKey]);

  useDocumentTitle(item?.title ?? "Item");

  // Refetch quietly, without showing the loading skeleton
  async function refreshItem() {
    try {
      setItem(await getItem(itemId));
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
        title="Item not found"
        text="It may have been removed, or the link is wrong."
        action={<Button to="/browse">Browse items</Button>}
      />
    );
  }

  if (failure === "error") {
    return <ErrorState onRetry={() => setReloadKey((k) => k + 1)} />;
  }

  const isOwner = !!userId && item.created_by === userId;
  const posted = formatDate(item.created_at);

  return (
    <div className="space-y-6">
      <Link
        to="/browse"
        className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink"
      >
        <ArrowLeft size={16} />
        Back to browse
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="overflow-hidden rounded-card border border-line bg-white">
          {item.image_url ? (
            <img
              src={optimizedImage(item.image_url, 1000)}
              alt={item.title}
              className="h-72 w-full object-cover lg:h-full lg:min-h-[420px]"
            />
          ) : (
            <div className="flex h-40 items-center justify-center bg-brand-50 text-brand-500 lg:h-full">
              <PackageSearch size={56} />
            </div>
          )}
        </div>

        <div className="flex flex-col rounded-card border border-line bg-white p-6 md:p-8">
          {item.hidden && <HiddenNotice />}
          <div className="flex items-center gap-2">
            <Badge status={item.status} />
            {item.archived && <Badge status="resolved">Archived</Badge>}
          </div>

          {isOwner && (
            <div className="mt-4 empty:hidden">
              <RenewNotice item={item} onRenewed={setItem} />
            </div>
          )}

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight md:text-4xl">
            {item.title}
          </h1>

          <ul className="mt-5 space-y-3">
            <DetailRow icon={MapPin}>{item.location}</DetailRow>
            {item.category && <DetailRow icon={Tag}>{item.category}</DetailRow>}
            
            {item.occurred_on && (
              <DetailRow icon={CalendarCheck}>
                {item.status === "found"
                  ? "Found on"
                  : item.status === "lost"
                  ? "Lost on"
                  : "Lost or found on"}{" "}
                {formatDate(item.occurred_on)}
              </DetailRow>
            )}

            {posted && <DetailRow icon={CalendarDays}>Posted {posted}</DetailRow>}
          </ul>

          <p className="mt-6 whitespace-pre-line text-sm leading-relaxed text-muted">
            {item.description}
          </p>

          {isAuthenticated && !isOwner && (
            <div className="mt-6 border-t border-line pt-4">
              <ReportButton
                label="Report this item"
                send={(payload) => reportItem(itemId, payload)}
              />
            </div>
          )}

          {isOwner && (
            <div className="mt-auto pt-6">
              <OwnerActions item={item} onChanged={refreshItem} />
            </div>
          )}
        </div>
      </div>

      <div className="space-y-6">
        {isAuthenticated && item.status === "resolved" && (
          // Side by side on wide screens. Either one can be absent.
          <div className="grid items-start gap-6 empty:hidden lg:grid-cols-2 lg:[&>*:only-child]:col-span-2">
            <HandoverCard key={itemId} itemId={itemId} />
            <ChatPanel key={`chat-${itemId}`} itemId={itemId} />
          </div>
        )}
        {!isOwner && !item.archived && (
          <ClaimForm
            key={itemId}
            itemId={itemId}
            resolved={item.status === "resolved"}
            question={item.verification_question}
          />
        )}
        <ClaimReviewPanel
          key={`${itemId}-${item.status}`}
          itemId={itemId}
          onChange={refreshItem}
        />
        <CommentSection
          key={itemId}
          itemId={itemId}
          closed={item.status === "resolved" && !isOwner}
        />
      </div>
    </div>
  );
}

export default ItemDetails;