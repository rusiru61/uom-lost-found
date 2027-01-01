import { useState } from "react";

import { renewItem } from "../api/items";
import { getErrorMessage } from "../lib/errors";
import { formatDate } from "../lib/format";
import Button from "./ui/Button";
import { useToast } from "./ui/Toast";

/** For the owner: the item is archived, or soon will be. */
function RenewNotice({ item, onRenewed }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  if (!item.archived && !item.archive_on) return null;

  async function renew() {
    setBusy(true);
    try {
      const renewed = await renewItem(item.id);
      toast.success("Renewed");
      onRenewed(renewed);
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't renew it."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400 bg-white px-4 py-3 text-sm">
      <p className="text-amber-700">
        {item.archived
          ? "Archived: it no longer appears in Browse or search."
          : `Will be archived on ${formatDate(item.archive_on)} unless you renew it.`}
      </p>
      <Button size="sm" variant="secondary" disabled={busy} onClick={renew}>
        {busy ? "Renewing..." : "Renew"}
      </Button>
    </div>
  );
}

export default RenewNotice;