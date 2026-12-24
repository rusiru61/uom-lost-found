import { useEffect, useState } from "react";
import { Bell, Trash2 } from "lucide-react";

import { deleteSavedSearch, getSavedSearches } from "../api/alerts";
import { getErrorMessage } from "../lib/errors";
import Button from "./ui/Button";
import { ErrorState } from "./ui/EmptyState";
import Skeleton from "./ui/Skeleton";
import { useToast } from "./ui/Toast";

function SavedSearches() {
  const toast = useToast();

  const [searches, setSearches] = useState(null); // null = still loading
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    let cancelled = false;

    getSavedSearches()
      .then((data) => {
        if (cancelled) return;
        setSearches(data);
        setFailed(false);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  async function remove(search) {
    setBusyId(search.id);
    try {
      await deleteSavedSearch(search.id);
      setSearches((list) => list.filter((s) => s.id !== search.id));
      toast.success("Search removed");
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't remove it. Try again."));
    } finally {
      setBusyId(null);
    }
  }

  if (failed) {
    return (
      <ErrorState
        onRetry={() => {
          setFailed(false);
          setSearches(null);
          setReloadKey((k) => k + 1);
        }}
      />
    );
  }

  if (searches === null) return <Skeleton className="h-20 w-full" />;

  if (searches.length === 0) {
    return (
      <p className="text-sm text-muted">
        No saved searches yet. Use <strong>Save this search</strong> on the Browse
        page and we'll alert you when something new matches.
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {searches.map((search) => (
        <li
          key={search.id}
          className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3"
        >
          <Bell size={18} className="shrink-0 text-brand-500" />
          <span className="min-w-0 flex-1 truncate text-sm font-semibold">
            {search.label}
          </span>
          <Button
            variant="ghost"
            size="sm"
            disabled={busyId === search.id}
            aria-label={`Remove saved search ${search.label}`}
            onClick={() => remove(search)}
          >
            <Trash2 size={16} />
            Remove
          </Button>
        </li>
      ))}
    </ul>
  );
}

export default SavedSearches;