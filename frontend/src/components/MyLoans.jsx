import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Handshake } from "lucide-react";

import { getMyLoans } from "../api/loans";
import { localDay } from "../lib/days";
import { formatDate } from "../lib/format";
import Button from "./ui/Button";
import EmptyState, { ErrorState } from "./ui/EmptyState";
import Skeleton from "./ui/Skeleton";

const STATUS = {
  requested: "Requested",
  approved: "Approved",
  handed_over: "Out on loan",
};

function MyLoans() {
  const [loans, setLoans] = useState(null);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    getMyLoans()
      .then((data) => {
        if (!cancelled) setLoans(data);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  if (failed) {
    return (
      <ErrorState
        onRetry={() => {
          setFailed(false);
          setReloadKey((k) => k + 1);
        }}
      />
    );
  }
  if (!loans) return <Skeleton className="h-20 w-full rounded-2xl" />;

  if (loans.length === 0) {
    return (
      <EmptyState
        icon={Handshake}
        title="Nothing borrowed or lent"
        text="Things you borrow or lend show up here."
        action={<Button to="/marketplace">Browse the marketplace</Button>}
      />
    );
  }

  return (
    <ul className="space-y-3">
      {loans.map((loan) => {
        const late = loan.status === "handed_over" && loan.due_on < localDay(0);

        return (
          <li key={loan.id}>
            <Link
              to={`/marketplace/${loan.listing_id}`}
              className="block rounded-2xl border border-line bg-white p-4 hover:shadow-soft"
            >
              <span className="block font-semibold">{loan.listing_title}</span>
              <span className="mt-1 block text-xs text-muted">
                {loan.role === "borrower" ? "Borrowing" : "Lending"} ·{" "}
                {STATUS[loan.status]} · due {formatDate(loan.due_on)}
              </span>
              {late && (
                <span className="mt-1 block text-xs font-semibold text-lost">
                  Overdue
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default MyLoans;