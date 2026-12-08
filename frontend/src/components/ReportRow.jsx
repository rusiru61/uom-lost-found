import { useState } from "react";
import { Link } from "react-router-dom";

import { dismissReport, removeComment, removeItem } from "../api/admin";
import { REPORT_REASONS } from "../lib/constants";
import { getErrorMessage } from "../lib/errors";
import { formatDateTime } from "../lib/format";
import Button from "./ui/Button";
import { useToast } from "./ui/Toast";

function reasonLabel(value) {
  return REPORT_REASONS.find((r) => r.value === value)?.label ?? value;
}

function ReportRow({ report, onChanged }) {
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const isItem = report.target_type === "item";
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
        <span className="rounded-full bg-ink px-2.5 py-1 font-semibold text-white">
          {isItem ? "Item" : "Comment"}
        </span>
        <span className="rounded-full bg-amber-100 px-2.5 py-1 font-semibold text-amber-700">
          {reasonLabel(report.reason)}
        </span>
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
        ) : isItem ? (
          <span className="font-semibold">{target.title}</span>
        ) : (
          <span className="whitespace-pre-line">{target.text}</span>
        )}
      </div>

      {target && (
        <Link
          to={`/items/${report.item_id}`}
          className="mt-2 inline-block text-sm font-semibold text-brand-600 hover:underline"
        >
          View item
        </Link>
      )}

      {report.status === "open" &&
        (confirming ? (
          <div className="mt-4">
            <p className="text-sm">
              {isItem
                ? "Remove this item and its claims, comments and chat? This can't be undone."
                : "Remove this comment? This can't be undone."}
            </p>
            <div className="mt-3 flex gap-2">
              <Button
                size="sm"
                variant="danger"
                disabled={busy}
                onClick={() =>
                  run(
                    () =>
                      isItem
                        ? removeItem(report.target_id)
                        : removeComment(report.target_id),
                    "Content removed"
                  )
                }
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
            {target && (
              <Button size="sm" variant="danger" onClick={() => setConfirming(true)}>
                {isItem ? "Remove item" : "Remove comment"}
              </Button>
            )}
          </div>
        ))}
    </div>
  );
}

export default ReportRow;