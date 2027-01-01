import { useState } from "react";

import { moveDueDate, updateLoan } from "../api/loans";
import { localDay } from "../lib/days";
import { formatDate } from "../lib/format";
import Button from "./ui/Button";
import { Input } from "./ui/Field";

/** One request or loan, as its owner sees it. */
function OwnerLoan({ loan, busy, run }) {
  const [due, setDue] = useState(loan.due_on);
  const out = loan.status === "handed_over";
  const overdue = out && loan.due_on < localDay(0);

  const button = (action, label, success, variant = "secondary") => (
    <Button
      size="sm"
      variant={variant}
      disabled={busy}
      onClick={() => run(() => updateLoan(loan.id, action), success)}
    >
      {label}
    </Button>
  );

  return (
    <li className="rounded-2xl border border-line p-4">
      <p className="font-semibold">
        {loan.borrower_name ?? "A student"}, returning {formatDate(loan.due_on)}
      </p>
      {loan.message && (
        <p className="mt-1 whitespace-pre-line text-sm">{loan.message}</p>
      )}
      {overdue && <p className="mt-1 text-sm font-semibold text-lost">Overdue</p>}
      {loan.return_reported && (
        <p className="mt-1 text-sm font-semibold">They say it's been returned.</p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {loan.status === "requested" && (
          <>
            {button("approve", "Approve", "Approved", "primary")}
            {button("decline", "Decline", "Declined")}
          </>
        )}
        {loan.status === "approved" && (
          <>
            {button("handover", "Mark as handed over", "Handed over", "primary")}
            {button("cancel", "Cancel loan", "Loan cancelled", "danger")}
          </>
        )}
        {out && button("confirm-return", "Confirm return", "Return confirmed", "primary")}
      </div>

      {out && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Input
            type="date"
            aria-label="New return date"
            className="max-w-48"
            min={localDay(0)}
            max={localDay(30)}
            value={due}
            onChange={(e) => setDue(e.target.value)}
          />
          <Button
            size="sm"
            variant="ghost"
            disabled={busy || !due || due === loan.due_on}
            onClick={() =>
              run(() => moveDueDate(loan.id, due), "Return date updated")
            }
          >
            Change date
          </Button>
        </div>
      )}
    </li>
  );
}

export default OwnerLoan;