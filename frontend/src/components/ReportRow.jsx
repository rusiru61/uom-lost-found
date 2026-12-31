import { useState } from "react";
import { Link } from "react-router-dom";

import {
  dismissReport,
  removeComment,
  removeItem,
  removeListing,
  removeMessage,
  restoreContent,
} from "../api/admin";
import { REPORT_REASONS } from "../lib/constants";
import { getErrorMessage } from "../lib/errors";
import { formatDateTime } from "../lib/format";
import BanControl from "./BanControl";
import Button from "./ui/Button";
import { useToast } from "./ui/Toast";

const KINDS = {
  item: {
    chip: "Item",
    link: (r) => `/items/${r.item_id}`,
    remove: (r) => removeItem(r.target_id),
    button: "Remove item",
    warning:
      "Remove this item and its claims, comments and chat? This can't be undone.",
  },
  listing: {
    chip: "Listing",
    link: (r) => `/marketplace/${r.item_id}`,
    remove: (r) => removeListing(r.target_id),
    button: "Remove listing",
    warning: "Remove this listing? This can't be undone.",
  },
  comment: {
    chip: "Comment",
    link: (r) => `/items/${r.item_id}`,
    remove: (r) => removeComment(r.target_id),
    button: "Remove comment",
    warning: "Remove this comment? This can't be undone.",
  },
  message: {
    chip: "Message",
    // Admins can't open private chats, so there is no link
    remove: (r) => removeMessage(r.target_id),
    button: "Remove message",
    warning: "Remove this message for both people? This can't be undone.",
  },
};

function reasonLabel(value) {
  return REPORT_REASONS.find((r) => r.value === value)?.label ?? value;
}

function ReportRow({ report, onChanged }) {
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const kind = KINDS[report.target_type];
  const target = report.target;

  async function run(action, message) {
    setBusy(true);
    try {
      await action();
      toast.success(message);
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, "That didn't work. Try again."));
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <div className="rounded-2xl border border-line bg-white p-4">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-full border border-ink bg-ink px-2.5 py-1 font-semibold text-white">
          {kind.chip}
        </span>
        <span className="rounded-full border border-amber-400 bg-white px-2.5 py-1 font-semibold text-amber-700">
          {reasonLabel(report.reason)}
        </span>
        {target?.hidden && (
          <span className="rounded-full border border-lost/30 bg-white px-2.5 py-1 font-semibold text-lost">
            Hidden from others
          </span>
        )}
        <span className="text-muted">
          Reported by {report.reporter_name ?? "a user"} ·{" "}
          {formatDateTime(report.created_at)}
        </span>
      </div>

      {report.details && (
        <p className="mt-3 whitespace-pre-line text-sm">{report.details}</p>
      )}

      <div className="mt-3 rounded-xl bg-cream px-3 py-2 text-sm">
        {!target ? (
          <span className="text-muted">This content was already removed.</span>
        ) : ["comment", "message"].includes(report.target_type) ? (
          <span className="whitespace-pre-line">{target.text}</span>
        ) : (
          <span className="font-semibold">{target.title}</span>
        )}
      </div>

      {target && kind.link && (
        <Link
          to={kind.link(report)}
          className="mt-2 inline-block text-sm font-semibold text-brand-600 hover:underline"
        >
          View item
        </Link>
      )}

      {report.status === "open" &&
        (confirming ? (
          <div className="mt-4">
            <p className="text-sm">{kind.warning}</p>
            <div className="mt-3 flex gap-2">
              <Button
                size="sm"
                variant="danger"
                disabled={busy}
                onClick={() => run(() => kind.remove(report), "Content removed")}
              >
                {busy ? "Removing..." : "Yes, remove"}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={() => setConfirming(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={() => run(() => dismissReport(report.id), "Report dismissed")}
            >
              Dismiss
            </Button>
            {target?.hidden && (
              <Button
                size="sm"
                variant="secondary"
                disabled={busy}
                onClick={() =>
                  run(
                    () => restoreContent(report.target_type, report.target_id),
                    "Content restored"
                  )
                }
              >
                Restore
              </Button>
            )}
            {target && (
              <Button size="sm" variant="danger" onClick={() => setConfirming(true)}>
                {kind.button}
              </Button>
            )}
            {target?.owner_id && (
              <BanControl
                userId={target.owner_id}
                label="Ban author"
                onChanged={onChanged}
              />
            )}
          </div>
        ))}
    </div>
  );
}

export default ReportRow;