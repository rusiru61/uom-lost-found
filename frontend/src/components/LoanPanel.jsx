import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { getLoans, requestLoan, updateLoan } from "../api/loans";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../lib/errors";
import { formatDate } from "../lib/format";
import Button from "./ui/Button";
import { Field, Input, Textarea } from "./ui/Field";
import { useToast } from "./ui/Toast";

const CARD = "rounded-card border border-line bg-white p-6 md:p-8";
const MAX_DAYS = 30;

/** A date this many days from today, as YYYY-MM-DD in the visitor's own day. */
function localDay(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const two = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

/** Borrow requests on a lend listing: a form for visitors, a queue for the owner. */
function LoanPanel({ listing, isOwner, onChanged }) {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const [loans, setLoans] = useState([]);
  const [reloadKey, setReloadKey] = useState(0);
  const [due, setDue] = useState(() => localDay(7));
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;

    getLoans(listing.id)
      .then((data) => {
        if (!cancelled) setLoans(data);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [listing.id, isAuthenticated, reloadKey]);

  async function run(action, success) {
    setBusy(true);
    try {
      await action();
      toast.success(success);
    } catch (err) {
      toast.error(getErrorMessage(err, "That didn't work. Try again."));
    } finally {
      setBusy(false);
      setReloadKey((k) => k + 1);
      onChanged?.();
    }
  }

  function submit(event) {
    event.preventDefault();
    run(
      () => requestLoan(listing.id, { due_on: due, message: message.trim() }),
      "Request sent"
    );
  }

  const button = (loan, action, label, success, variant = "secondary") => (
    <Button
      size="sm"
      variant={variant}
      disabled={busy}
      onClick={() => run(() => updateLoan(loan.id, action), success)}
    >
      {label}
    </Button>
  );

  if (!isAuthenticated) {
    return (
      <section className={CARD}>
        <p className="text-sm">
          <Link to="/login" className="font-semibold text-brand-600 hover:underline">
            Log in
          </Link>{" "}
          to ask to borrow this.
        </p>
      </section>
    );
  }

  if (isOwner) {
    return (
      <section className={CARD}>
        <h2 className="text-xl font-bold tracking-tight">Borrow requests</h2>
        {loans.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No requests yet.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {loans.map((loan) => (
              <li key={loan.id} className="rounded-2xl border border-line p-4">
                <p className="font-semibold">
                  {loan.borrower_name ?? "A student"}, returning{" "}
                  {formatDate(loan.due_on)}
                </p>
                {loan.message && (
                  <p className="mt-1 whitespace-pre-line text-sm">{loan.message}</p>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  {loan.status === "requested" ? (
                    <>
                      {button(loan, "approve", "Approve", "Approved", "primary")}
                      {button(loan, "decline", "Decline", "Declined")}
                    </>
                  ) : (
                    <>
                      <span className="self-center text-sm font-semibold text-found">
                        Approved
                      </span>
                      {button(loan, "cancel", "Cancel loan", "Loan cancelled", "danger")}
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  }

  const mine = loans[0];
  const waiting = mine && ["requested", "approved"].includes(mine.status);

  return (
    <section className={CARD}>
      <h2 className="text-xl font-bold tracking-tight">Borrow this</h2>

      {waiting ? (
        <div className="mt-3 space-y-3 text-sm">
          <p>
            {mine.status === "approved"
              ? "Approved. Message the owner to arrange the pickup."
              : "Waiting for the owner to answer."}{" "}
            Return date: {formatDate(mine.due_on)}.
          </p>
          {button(mine, "cancel", "Cancel request", "Cancelled")}
        </div>
      ) : listing.lent_out ? (
        <p className="mt-2 text-sm text-muted">It's lent out right now.</p>
      ) : (
        <form onSubmit={submit} className="mt-4 space-y-4">
          {mine?.status === "declined" && (
            <p className="text-sm text-muted">Your last request was declined.</p>
          )}
          <Field label="I'll return it by" htmlFor="due">
            <Input
              id="due"
              type="date"
              required
              min={localDay(0)}
              max={localDay(MAX_DAYS)}
              value={due}
              onChange={(e) => setDue(e.target.value)}
            />
          </Field>
          <Field label="Message (optional)" htmlFor="loan-message">
            <Textarea
              id="loan-message"
              rows={2}
              maxLength={500}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </Field>
          <Button type="submit" disabled={busy || !due}>
            Ask to borrow
          </Button>
          <p className="text-xs text-muted">
            Borrowing is free. The app records who borrowed what, but it can't get an
            item back, so lend only what you can afford to lose.
          </p>
        </form>
      )}
    </section>
  );
}

export default LoanPanel;