import { useEffect, useState } from "react";

import { approveClaim, getClaims, rejectClaim } from "../api/claims";
import { getErrorMessage } from "../lib/errors";
import { formatDateTime } from "../lib/format";
import Badge from "./ui/Badge";
import Button from "./ui/Button";
import { useToast } from "./ui/Toast";

function ClaimReviewPanel({ itemId, onChange }) {
  const toast = useToast();

  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    getClaims(itemId)
      .then((data) => {
        if (!cancelled) setClaims(data.items);
      })
      .catch(() => {
        // Non-owners are refused by the API, so they simply see no panel
        if (!cancelled) setClaims([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [itemId, reloadKey]);

  async function decide(claim, action, doneMessage) {
    setActingId(claim.id);
    try {
      await action(itemId, claim.id);
      toast.success(doneMessage);
      setReloadKey((k) => k + 1);
      onChange?.();
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't update this claim. Try again."));
    } finally {
      setActingId(null);
    }
  }

  if (loading || claims.length === 0) return null;

  const approved = claims.some((c) => c.status === "approved");
  const pending = claims.some((c) => c.status === "pending");

  const list = (
    <ul className="mt-5 space-y-3">
      {claims.map((claim) => (
        <li key={claim.id} className="rounded-2xl border border-line p-4">
          <div className="flex items-center justify-between gap-3">
            <Badge status={claim.status} />
            <span className="text-xs text-muted">
              {formatDateTime(claim.created_at)}
            </span>
          </div>

          {claim.answer && (
            <div className="mt-3 rounded-xl bg-brand-50 px-3 py-2 text-sm">
              <p className="text-xs font-semibold text-brand-600">
                Answer to your question
              </p>
              <p className="mt-0.5 whitespace-pre-line">{claim.answer}</p>
            </div>
          )}

          <p className="mt-3 whitespace-pre-line text-sm">{claim.proof}</p>

          {claim.status === "pending" && (
            <div className="mt-4 flex gap-2">
              <Button
                size="sm"
                disabled={actingId === claim.id}
                onClick={() => decide(claim, approveClaim, "Claim approved")}
              >
                Approve
              </Button>
              <Button
                size="sm"
                variant="danger"
                disabled={actingId === claim.id}
                onClick={() => decide(claim, rejectClaim, "Claim rejected")}
              >
                Reject
              </Button>
            </div>
          )}
        </li>
      ))}
    </ul>
  );

  // Once one is approved there's nothing left to decide, so fold them away
  if (approved) {
    return (
      <details className="rounded-card border border-line bg-white p-6 md:px-8">
        <summary className="cursor-pointer font-bold">
          {claims.length === 1 ? "Approved claim" : `Claims (${claims.length}), one approved`}
        </summary>
        {list}
      </details>
    );
  }

  return (
    <section className="rounded-card border border-line bg-white p-6 md:p-8">
      <h2 className="text-xl font-bold tracking-tight">Claims on this item</h2>
      <p className="mt-1 text-sm text-muted">
        Only you can see these.
        {pending && " Approve the claim that proves ownership."}
      </p>
      {list}
    </section>
  );
}

export default ClaimReviewPanel;