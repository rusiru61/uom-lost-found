import { useEffect, useState } from "react";

import { getErrorMessage } from "../lib/errors";
import { ErrorState } from "./ui/EmptyState";
import Button from "./ui/Button";
import Skeleton from "./ui/Skeleton";
import { useToast } from "./ui/Toast";

/**
 * fetchPage(page, filter) must return the API's paginated shape.
 * Give the component a `key` that changes with the filter so it resets.
 */
function PagedList({ fetchPage, filter = "", renderItem, empty }) {
  const toast = useToast();

  const [items, setItems] = useState([]);
  const [nextPage, setNextPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    fetchPage(1, filter)
      .then((data) => {
        if (cancelled) return;
        setItems(data.items);
        setNextPage(data.has_next ? data.next_page : null);
        setFailed(false);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [fetchPage, filter, reloadKey]);

  async function loadMore() {
    setLoadingMore(true);
    try {
      const data = await fetchPage(nextPage, filter);
      setItems((list) => [...list, ...data.items]);
      setNextPage(data.has_next ? data.next_page : null);
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't load more."));
    } finally {
      setLoadingMore(false);
    }
  }

  if (failed) {
    return (
      <ErrorState
        onRetry={() => {
          setFailed(false);
          setLoading(true);
          setReloadKey((k) => k + 1);
        }}
      />
    );
  }

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    );
  }

  if (items.length === 0) return empty;

  return (
    <>
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.id}>{renderItem(item)}</li>
        ))}
      </ul>

      {nextPage && (
        <Button
          variant="secondary"
          size="sm"
          className="mt-4"
          disabled={loadingMore}
          onClick={loadMore}
        >
          {loadingMore ? "Loading..." : "Load more"}
        </Button>
      )}
    </>
  );
}

export default PagedList;