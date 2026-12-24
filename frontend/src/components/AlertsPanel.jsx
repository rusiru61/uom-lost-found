import { useState } from "react";
import { BellRing } from "lucide-react";

import { getAlerts, markAlertsRead } from "../api/alerts";
import { getErrorMessage } from "../lib/errors";
import { AlertRow } from "./ActivityRows";
import PagedList from "./PagedList";
import SavedSearches from "./SavedSearches";
import Button from "./ui/Button";
import EmptyState from "./ui/EmptyState";
import { useToast } from "./ui/Toast";

function AlertsPanel({ unread, onRead }) {
  const toast = useToast();
  const [reloadKey, setReloadKey] = useState(0);
  const [busy, setBusy] = useState(false);

  async function markRead() {
    setBusy(true);
    try {
      await markAlertsRead();
      onRead();
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't mark them as read. Try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-10">
      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold tracking-tight">New matches</h2>
          {unread > 0 && (
            <Button variant="secondary" size="sm" disabled={busy} onClick={markRead}>
              Mark all as read
            </Button>
          )}
        </div>

        <PagedList
          key={reloadKey}
          fetchPage={getAlerts}
          renderItem={(alert) => <AlertRow alert={alert} />}
          empty={
            <EmptyState
              icon={BellRing}
              title="No matches yet"
              text="Save a search on the Browse page and we'll alert you when a new item matches."
              action={<Button to="/browse">Go to Browse</Button>}
            />
          }
        />
      </section>

      <section>
        <h2 className="mb-4 text-xl font-bold tracking-tight">Saved searches</h2>
        <SavedSearches />
      </section>
    </div>
  );
}

export default AlertsPanel;