import { useId, useState } from "react";
import { Flag } from "lucide-react";

import { REPORT_REASONS } from "../lib/constants";
import { getErrorMessage } from "../lib/errors";
import Button from "./ui/Button";
import { Field, Select, Textarea } from "./ui/Field";
import { useToast } from "./ui/Toast";

/** `send` receives { reason, details } and returns a promise. */
function ReportButton({ send, label = "Report", startOpen = false, onCancel, note }) {
  const toast = useToast();
  const id = useId();

  const [open, setOpen] = useState(startOpen);
  const [reason, setReason] = useState(REPORT_REASONS[0].value);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);

    try {
      await send({ reason, details: details.trim() || null });
      toast.success("Report sent. Thanks for helping.");
      setSent(true);
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't send your report. Try again."));
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return <p className="text-xs text-muted">Thanks, your report was sent.</p>;
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-lost"
      >
        <Flag size={14} />
        {label}
      </button>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="mt-2 space-y-3 rounded-2xl border border-line bg-white p-4"
    >
      {note && <p className="text-xs text-muted">{note}</p>}
      <Field label="Reason" htmlFor={`${id}-reason`}>
        <Select
          id={`${id}-reason`}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        >
          {REPORT_REASONS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Details (optional)" htmlFor={`${id}-details`}>
        <Textarea
          id={`${id}-details`}
          rows={2}
          maxLength={300}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
        />
      </Field>

      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={busy}>
          {busy ? "Sending..." : "Send report"}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={() => (onCancel ? onCancel() : setOpen(false))}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}

export default ReportButton;