import { History } from "lucide-react";

import { getActions } from "../api/admin";
import { formatDateTime } from "../lib/format";
import PagedList from "./PagedList";
import EmptyState from "./ui/EmptyState";

const LABELS = {
  ban_user: "Banned a user",
  unban_user: "Unbanned a user",
  delete_user: "Deleted a banned account",
  remove_item: "Removed an item",
  remove_listing: "Removed a listing",
  remove_comment: "Removed a comment",
  restore_item: "Restored an item",
  restore_listing: "Restored a listing",
  restore_comment: "Restored a comment",
  remove_message: "Removed a chat message",
  dismiss_report: "Dismissed a report",
};

function ActionRow({ entry }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-4 text-sm">
      <p className="font-semibold">
        {LABELS[entry.action] ?? entry.action}
        {entry.label && `: ${entry.label}`}
      </p>
      {entry.reason && <p className="mt-1">Reason: {entry.reason}</p>}
      <p className="mt-1 text-xs text-muted">
        By {entry.admin_name ?? "an admin"}, {formatDateTime(entry.created_at)}
      </p>
    </div>
  );
}

function AdminLog() {
  return (
    <PagedList
      fetchPage={getActions}
      renderItem={(entry) => <ActionRow entry={entry} />}
      empty={
        <EmptyState
          icon={History}
          title="No actions yet"
          text="Bans, removals and restores are listed here."
        />
      }
    />
  );
}

export default AdminLog;