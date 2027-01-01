import { useEffect, useState } from "react";
import { ClipboardList, PackageSearch, Store } from "lucide-react";

import { getMyClaims, getMyItems, getMySummary } from "../api/activity";
import { MyClaimRow, MyListingRow } from "../components/ActivityRows";
import MyItemEntry from "../components/MyItemEntry";
import MyLoans from "../components/MyLoans";
import PagedList from "../components/PagedList";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import { STATUSES } from "../lib/constants";
import { Link } from "react-router-dom";
import { getProfile } from "../api/profile";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { getMyListings } from "../api/listings";
import { getUnreadAlertCount } from "../api/alerts";
import AlertsPanel from "../components/AlertsPanel";

const TABS = [
  { id: "posts", label: "My posts" },
  { id: "claims", label: "My claims" },
  { id: "listings", label: "My listings" },
  { id: "loans", label: "Loans" },
  { id: "alerts", label: "Alerts" },
];

const FILTERS = [{ value: "", label: "All" }, ...STATUSES];

function Stat({ label, value, highlight = false }) {
  return (
    <div
      className={`rounded-card border p-5 ${
        highlight ? "border-amber-400 bg-white" : "border-line bg-white"
      }`}
    >
      <p className="text-3xl font-extrabold tracking-tight">{value}</p>
      <p className="mt-1 text-sm text-muted">{label}</p>
    </div>
  );
}

function MyActivity() {
  useDocumentTitle("My activity");
  const [tab, setTab] = useState("posts");
  const [status, setStatus] = useState("");
  const [summary, setSummary] = useState(null);
  const [needsContact, setNeedsContact] = useState(false);
  const [unreadAlerts, setUnreadAlerts] = useState(0);

  useEffect(() => {
    let cancelled = false;

    getMySummary()
      .then((data) => {
        if (!cancelled) setSummary(data);
      })
      .catch(() => {});

    getProfile()
      .then((profile) => {
        if (!cancelled) setNeedsContact(!profile.phone);
      })
      .catch(() => {});

    getUnreadAlertCount()
      .then((n) => {
        if (!cancelled) setUnreadAlerts(n);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  const chip = (active) =>
    `rounded-full px-4 py-2 text-sm font-semibold transition ${
      active
        ? "bg-ink text-white"
        : "border border-line bg-white text-muted hover:text-ink"
    }`;

  return (
    <div>
      <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">
        My activity
      </h1>
      <p className="mt-2 text-muted">
        Your posts, the claims you sent, and claims waiting for your review.
      </p>

      {needsContact && (
        <div className="mt-6 rounded-2xl bg-brand-50 px-4 py-3 text-sm">
          Add a contact number so people can reach you after a claim is approved.{" "}
          <Link
            to="/profile"
            className="font-semibold text-brand-600 hover:underline"
          >
            Add it in your profile
          </Link>
        </div>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Stat label="Items you posted" value={summary?.items ?? "–"} />
        <Stat label="Claims you sent" value={summary?.claims_sent ?? "–"} />
        <Stat
          label="Claims to review"
          value={summary?.pending_to_review ?? "–"}
          highlight={(summary?.pending_to_review ?? 0) > 0}
        />
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={tab === t.id}
            onClick={() => setTab(t.id)}
            className={chip(tab === t.id)}
          >
            {t.label}
            {t.id === "alerts" && unreadAlerts > 0 && (
              <span className="ml-2 rounded-full bg-lost px-2 py-0.5 text-xs text-white">
                {unreadAlerts}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="mt-5">
        {tab === "loans" ? (
          <MyLoans />
        ) : tab === "alerts" ? (
          <AlertsPanel unread={unreadAlerts} onRead={() => setUnreadAlerts(0)} />
        ) : tab === "listings" ? (
          <PagedList
            key="listings"
            fetchPage={getMyListings}
            renderItem={(listing) => <MyListingRow listing={listing} />}
            empty={
              <EmptyState
                icon={Store}
                title="You haven't listed anything"
                text="Got a spare textbook or calculator? List it for other students."
                action={<Button to="/marketplace/new">Sell something</Button>}
              />
            }
          />
        ) : tab === "posts" ? (
          <>
            <div className="mb-4 flex flex-wrap gap-2">
              {FILTERS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  aria-pressed={status === f.value}
                  onClick={() => setStatus(f.value)}
                  className={chip(status === f.value)}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <PagedList
              key={`posts-${status}`}
              fetchPage={getMyItems}
              filter={status}
              renderItem={(item) => <MyItemEntry item={item} />}
              empty={
                status ? (
                  <EmptyState
                    icon={PackageSearch}
                    title="Nothing here"
                    text="You have no posts with this status."
                  />
                ) : (
                  <EmptyState
                    icon={ClipboardList}
                    title="You haven't posted anything yet"
                    text="Lost or found something? Post it and let people claim it."
                    action={<Button to="/create-item">Post an item</Button>}
                  />
                )
              }
            />
          </>
        ) : (
          <PagedList
            key="claims"
            fetchPage={getMyClaims}
            renderItem={(claim) => <MyClaimRow claim={claim} />}
            empty={
              <EmptyState
                icon={ClipboardList}
                title="You haven't sent any claims"
                text="Found your lost item on the browse page? Send a claim with proof."
                action={<Button to="/browse">Browse items</Button>}
              />
            }
          />
        )}
      </div>
    </div>
  );
}

export default MyActivity;