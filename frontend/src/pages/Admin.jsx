import { useState } from "react";
import { Shield, ShieldCheck } from "lucide-react";

import { getReports } from "../api/admin";
import PagedList from "../components/PagedList";
import ReportRow from "../components/ReportRow";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import Skeleton from "../components/ui/Skeleton";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useIsAdmin } from "../hooks/useIsAdmin";

const TABS = [
  { value: "open", label: "Open" },
  { value: "dismissed", label: "Dismissed" },
  { value: "actioned", label: "Removed" },
];

function Admin() {
  useDocumentTitle("Admin");
  const { isAdmin, ready } = useIsAdmin();

  const [status, setStatus] = useState("open");
  const [reloadKey, setReloadKey] = useState(0);

  if (!ready) return <Skeleton className="h-64 w-full rounded-card" />;

  if (!isAdmin) {
    return (
      <EmptyState
        icon={Shield}
        title="Admins only"
        text="You don't have access to this page."
        action={<Button to="/browse">Browse items</Button>}
      />
    );
  }

  const chip = (active) =>
    `rounded-full px-4 py-2 text-sm font-semibold transition ${
      active
        ? "bg-ink text-white"
        : "border border-line bg-white text-muted hover:text-ink"
    }`;

  return (
    <div>
      <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">
        Moderation
      </h1>
      <p className="mt-2 text-muted">
        Review reports. Dismiss the ones that are fine and remove what breaks
        the rules.
      </p>

      <div className="mt-8 flex gap-2">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            aria-pressed={status === t.value}
            onClick={() => setStatus(t.value)}
            className={chip(status === t.value)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-5">
        <PagedList
          key={`${status}-${reloadKey}`}
          fetchPage={getReports}
          filter={status}
          renderItem={(report) => (
            <ReportRow
              report={report}
              onChanged={() => setReloadKey((k) => k + 1)}
            />
          )}
          empty={
            <EmptyState
              icon={ShieldCheck}
              title={status === "open" ? "No open reports" : "Nothing here"}
              text={
                status === "open"
                  ? "Everything has been reviewed."
                  : "No reports with this status."
              }
            />
          }
        />
      </div>
    </div>
  );
}

export default Admin;