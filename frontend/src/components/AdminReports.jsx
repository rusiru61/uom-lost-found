import { useState } from "react";
import { ShieldCheck } from "lucide-react";

import { getReports } from "../api/admin";
import PagedList from "./PagedList";
import ReportRow from "./ReportRow";
import EmptyState from "./ui/EmptyState";
import { chip } from "../lib/chip";

const TABS = [
  { value: "open", label: "Open" },
  { value: "dismissed", label: "Dismissed" },
  { value: "actioned", label: "Removed" },
];

function AdminReports() {
  const [status, setStatus] = useState("open");
  const [reloadKey, setReloadKey] = useState(0);

  return (
    <>
      <div className="flex gap-2">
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
    </>
  );
}

export default AdminReports;