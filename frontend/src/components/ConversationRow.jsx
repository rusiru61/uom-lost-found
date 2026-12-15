import { Link } from "react-router-dom";

import { formatDateTime } from "../lib/format";
import { Thumb } from "./ActivityRows";

function ConversationRow({ conversation }) {
  const { id, role, other_name: otherName, listing, last_message: last, unread } =
    conversation;

  const who = role === "buyer" ? "Seller" : "Buyer";
  const preview = `${last.mine ? "You: " : ""}${last.text}`;

  return (
    <Link
      to={`/messages/${id}`}
      className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3 transition hover:shadow-soft"
    >
      <Thumb url={listing?.image_url} />

      <span className="min-w-0 flex-1">
        <span
          className={`block truncate ${unread ? "font-extrabold" : "font-semibold"}`}
        >
          {listing ? listing.title : "Listing removed"}
        </span>
        <span className="block truncate text-xs text-muted">
          {`${who}: ${otherName ?? "a student"}`}
        </span>
        <span
          className={`mt-0.5 block truncate text-sm ${unread ? "text-ink" : "text-muted"}`}
        >
          {preview}
        </span>
      </span>

      <span className="flex shrink-0 flex-col items-end gap-2 text-xs text-muted">
        {formatDateTime(last.created_at)}
        {unread && (
          <span
            aria-label="Unread messages"
            className="h-2.5 w-2.5 rounded-full bg-brand-500"
          />
        )}
      </span>
    </Link>
  );
}

export default ConversationRow;