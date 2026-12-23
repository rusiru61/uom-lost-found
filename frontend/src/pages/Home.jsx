import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SearchX } from "lucide-react";

import { getItems } from "../api/items";
import ItemCard, { ItemCardSkeleton } from "../components/ItemCard";
import Button from "../components/ui/Button";
import EmptyState, { ErrorState } from "../components/ui/EmptyState";
import { Input, Select } from "../components/ui/Field";
import { LOCATIONS, STATUSES } from "../lib/constants";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

const PAGE_SIZE = 9;
const EMPTY = { search: "", location: "", status: "", sort: "newest" };

function Home() {
  useDocumentTitle("Browse items");
  const [searchParams] = useSearchParams();
  const initialLocation = searchParams.get("location") || "";

  const [draft, setDraft] = useState({ ...EMPTY, location: initialLocation });
  const [applied, setApplied] = useState({ ...EMPTY, location: initialLocation });
  const [page, setPage] = useState(1);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(false);

      const params = { page, page_size: PAGE_SIZE, sort: applied.sort };
      if (applied.search.trim()) params.search = applied.search.trim();
      if (applied.location) params.location = applied.location;
      if (applied.status) params.status = applied.status;

      try {
        const result = await getItems(params);
        if (!cancelled) setData(result);
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [applied, page, reloadKey]);

  const hasFilters =
    applied.search || applied.location || applied.status || applied.sort !== "newest";

  function handleSubmit(e) {
    e.preventDefault();
    setPage(1);
    setApplied(draft);
  }

  // Dropdowns apply immediately
  function updateSelect(key, value) {
    const next = { ...draft, [key]: value };
    setDraft(next);
    setApplied(next);
    setPage(1);
  }

  function handleReset() {
    setDraft(EMPTY);
    setApplied(EMPTY);
    setPage(1);
  }

  function goToPage(n) {
    setPage(n);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">
          Browse items
        </h1>
        <p className="mt-2 max-w-xl text-muted">
          Search what people lost or found around campus.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mb-8 rounded-card border border-line bg-white p-4 md:p-5"
      >
        <div className="grid gap-3 md:grid-cols-[2fr_1fr_1fr_1fr]">
          <div className="relative">
            <Search
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
            />
            <Input
              aria-label="Search items"
              className="pl-11"
              placeholder="Search by name or description"
              value={draft.search}
              onChange={(e) => setDraft({ ...draft, search: e.target.value })}
            />
          </div>

          <Select
            aria-label="Location"
            value={draft.location}
            onChange={(e) => updateSelect("location", e.target.value)}
          >
            <option value="">All locations</option>
            {LOCATIONS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Status"
            value={draft.status}
            onChange={(e) => updateSelect("status", e.target.value)}
          >
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Sort"
            value={draft.sort}
            onChange={(e) => updateSelect("sort", e.target.value)}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </Select>
        </div>

        <div className="mt-3 flex gap-2">
          <Button type="submit" size="sm">
            Search
          </Button>
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={handleReset}>
              Clear filters
            </Button>
          )}
        </div>
      </form>

      {error ? (
        <ErrorState onRetry={() => setReloadKey((k) => k + 1)} />
      ) : loading ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:gap-6 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <ItemCardSkeleton key={i} />
          ))}
        </div>
      ) : data?.items.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No items found"
          text={
            hasFilters
              ? "Nothing matches these filters. Try a different search or clear them."
              : "Nothing has been posted yet. Be the first to post an item."
          }
          action={
            hasFilters ? (
              <Button variant="secondary" onClick={handleReset}>
                Clear filters
              </Button>
            ) : (
              <Button to="/create-item">Post an item</Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:gap-6 lg:grid-cols-3">
          {data.items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      )}

      {!loading && !error && data && data.total_pages > 1 && (
        <div className="mt-10 flex items-center justify-center gap-4">
          <Button
            variant="secondary"
            size="sm"
            disabled={!data.has_previous}
            onClick={() => goToPage(data.previous_page)}
          >
            Previous
          </Button>

          <span className="text-sm font-semibold text-muted">
            Page {data.page} of {data.total_pages}
          </span>

          <Button
            variant="secondary"
            size="sm"
            disabled={!data.has_next}
            onClick={() => goToPage(data.next_page)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}

export default Home;