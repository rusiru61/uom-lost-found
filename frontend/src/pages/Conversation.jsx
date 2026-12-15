import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, MessageCircle } from "lucide-react";

import { getConversation } from "../api/conversations";
import { Thumb } from "../components/ActivityRows";
import ConversationChat from "../components/ConversationChat";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import EmptyState, { ErrorState } from "../components/ui/EmptyState";
import Skeleton from "../components/ui/Skeleton";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { formatPrice } from "../lib/format";

function Conversation() {
  const { conversationId } = useParams();

  const [conversation, setConversation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState(null); // null | "notfound" | "error"
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    getConversation(conversationId)
      .then((data) => {
        if (!cancelled) setConversation(data);
      })
      .catch((err) => {
        if (cancelled) return;
        const code = err.response?.status;
        setFailure([400, 404, 422].includes(code) ? "notfound" : "error");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [conversationId, reloadKey]);

  useDocumentTitle(
    conversation?.listing ? `Chat: ${conversation.listing.title}` : "Messages"
  );

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Skeleton className="h-20 w-full rounded-card" />
        <Skeleton className="h-96 w-full rounded-card" />
      </div>
    );
  }

  if (failure === "notfound") {
    return (
      <EmptyState
        icon={MessageCircle}
        title="Conversation not found"
        text="It may have been removed, or the link is wrong."
        action={<Button to="/messages">Back to messages</Button>}
      />
    );
  }

  if (failure === "error") {
    return (
      <ErrorState
        onRetry={() => {
          setFailure(null);
          setLoading(true);
          setReloadKey((k) => k + 1);
        }}
      />
    );
  }

  const { listing, role, other_name: otherName } = conversation;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        to="/messages"
        className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink"
      >
        <ArrowLeft size={16} />
        Back to messages
      </Link>

      {listing ? (
        <Link
          to={`/marketplace/${listing.id}`}
          className="flex items-center gap-3 rounded-card border border-line bg-white p-4 transition hover:shadow-soft"
        >
          <Thumb url={listing.image_url} />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{listing.title}</span>
            <span className="text-sm font-bold text-brand-600">
              {formatPrice(listing.price)}
            </span>
          </span>
          {listing.status === "sold" && <Badge status="sold">Sold</Badge>}
        </Link>
      ) : (
        <p className="rounded-card border border-line bg-white p-4 text-sm text-muted">
          This listing was removed.
        </p>
      )}

      <p className="text-sm text-muted">
        {role === "buyer"
          ? `You're chatting with the seller, ${otherName ?? "a student"}.`
          : `You're chatting with a buyer, ${otherName ?? "a student"}.`}
      </p>

      <ConversationChat key={conversationId} conversationId={conversationId} />
    </div>
  );
}

export default Conversation;