import { useEffect, useState } from "react";
import { Search, SearchX } from "lucide-react";

import { getListings } from "../api/listings";
import ListingCard, { ListingCardSkeleton } from "../components/ListingCard";
import Button from "../components/ui/Button";
import EmptyState, { ErrorState } from "../components/ui/EmptyState";
import { Input, Select } from "../components/ui/Field";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { LISTING_CATEGORIES, LISTING_SORTS, LOCATIONS } from "../lib/constants";
import { chip } from "../lib/chip";

const PAGE_SIZE = 12;
const EMPTY = {
  kind: "",
  search: "",
  category: "",
  location: "",
  maxPrice: "",
  sort: "newest",
};
const KINDS = [
  { value: "", label: "All" },
  { value: "sale", label: "For sale" },
  { value: "lend", label: "To borrow" },
];

function Marketplace() {
  useDocumentTitle("Marketplace");

  const [draft, setDraft] = useState(EMPTY);
  const [applied, setApplied] = useState(EMPTY);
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
      if (applied.kind) params.kind = applied.kind;
      if (applied.search.trim()) params.search = applied.search.trim();
      if (applied.category) params.category = applied.category;
      if (applied.location) params.location = applied.location;

      const maxPrice = Number(applied.maxPrice);
      if (applied.maxPrice !== "" && Number.isFinite(maxPrice) && maxPrice >= 0) {
        params.max_price = maxPrice;
      }

      try {
        const result = await getListings(params);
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
    applied.kind ||
    applied.search ||
    applied.category ||
    applied.location ||
    applied.maxPrice !== "" ||
    applied.sort !== "newest";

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
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">
            Marketplace
          </h1>
          <p className="mt-2 max-w-xl text-muted">
            Second-hand books, calculators and hostel items from students.
          </p>
        </div>
        <Button to="/marketplace/new">Sell something</Button>
      </div>

      <div className="mb-4 flex gap-2">
        {KINDS.map((k) => (
          <button
            key={k.value}
            type="button"
            aria-pressed={draft.kind === k.value}
            onClick={() => updateSelect("kind", k.value)}
            className={chip(draft.kind === k.value)}
          >
            {k.label}
          </button>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="mb-8 rounded-card border border-line bg-white p-4 md:p-5"
      >
        <div className="relative">
          <Search
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
          />
          <Input
            aria-label="Search listings"
            className="pl-11"
            placeholder="Search by title or description"
            value={draft.search}
            onChange={(e) => setDraft({ ...draft, search: e.target.value })}
          />
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            aria-label="Category"
            value={draft.category}
            onChange={(e) => updateSelect("category", e.target.value)}
          >
            <option value="">All categories</option>
            {LISTING_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>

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
            aria-label="Sort"
            value={draft.sort}
            onChange={(e) => updateSelect("sort", e.target.value)}
          >
            {LISTING_SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>

          <Input
            aria-label="Maximum price"
            type="number"
            inputMode="numeric"
            min="0"
            placeholder="Max price (Rs)"
            value={draft.maxPrice}
            onChange={(e) => setDraft({ ...draft, maxPrice: e.target.value })}
          />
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
            <ListingCardSkeleton key={i} />
          ))}
        </div>
      ) : data?.items.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No listings found"
          text={
            hasFilters
              ? "Nothing matches these filters. Try a different search or clear them."
              : "Nothing is for sale yet. Be the first to list something."
          }
          action={
            hasFilters ? (
              <Button variant="secondary" onClick={handleReset}>
                Clear filters
              </Button>
            ) : (
              <Button to="/marketplace/new">Sell something</Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:gap-6 lg:grid-cols-3">
          {data.items.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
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

export default Marketplace;