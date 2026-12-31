import { useState } from "react";
import { Shield } from "lucide-react";

import AdminLog from "../components/AdminLog";
import AdminReports from "../components/AdminReports";
import AdminUsers from "../components/AdminUsers";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import Skeleton from "../components/ui/Skeleton";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useIsAdmin } from "../hooks/useIsAdmin";

const SECTIONS = [
  { value: "reports", label: "Reports", View: AdminReports },
  { value: "users", label: "Users", View: AdminUsers },
  { value: "log", label: "Log", View: AdminLog },
];

function Admin() {
  useDocumentTitle("Admin");
  const { isAdmin, ready } = useIsAdmin();
  const [section, setSection] = useState("reports");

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

  const { View } = SECTIONS.find((s) => s.value === section);

  return (
    <div>
      <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">
        Moderation
      </h1>
      <p className="mt-2 text-muted">
        Review reports, ban people who break the rules, and see what admins have
        done.
      </p>

      <nav aria-label="Moderation sections" className="mt-8 flex gap-6 border-b border-line">
        {SECTIONS.map((s) => (
          <button
            key={s.value}
            type="button"
            aria-current={section === s.value ? "page" : undefined}
            onClick={() => setSection(s.value)}
            className={`-mb-px border-b-2 pb-3 text-sm font-semibold ${
              section === s.value
                ? "border-brand-500 text-ink"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {s.label}
          </button>
        ))}
      </nav>

      <div className="mt-5">
        <View />
      </div>
    </div>
  );
}

export default Admin;