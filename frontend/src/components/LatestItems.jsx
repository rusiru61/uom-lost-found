import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, PackageSearch } from "lucide-react";

import { getItems } from "../api/items";
import Badge from "./ui/Badge";
import Skeleton from "./ui/Skeleton";

/** Newest real items for the landing page. Hides itself if there are none. */
function LatestItems() {
  const [items, setItems] = useState(null); // null = still loading

  useEffect(() => {
    let cancelled = false;

    getItems({ page: 1, page_size: 3, sort: "newest" })
      .then((data) => {
        if (!cancelled) setItems(data.items);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (items && items.length === 0) return null;

  return (
    <div className="w-full max-w-md justify-self-center rounded-card border border-line bg-white p-5 shadow-soft">
      <h2 className="mb-3 text-sm font-bold">Recently posted</h2>

      <ul className="space-y-2">
        {items === null
          ? Array.from({ length: 3 }, (_, i) => (
              <li key={i}>
                <Skeleton className="h-16 w-full" />
              </li>
            ))
          : items.map((item) => (
              <li key={item.id}>
                <Link
                  to={`/items/${item.id}`}
                  className="flex items-center gap-3 rounded-2xl p-2 transition hover:bg-brand-50"
                >
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt=""
                      className="h-12 w-12 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
                      <PackageSearch size={20} />
                    </span>
                  )}

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {item.title}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-muted">
                      <MapPin size={12} />
                      {item.location}
                    </span>
                  </span>

                  <Badge status={item.status} />
                </Link>
              </li>
            ))}
      </ul>

      <Link
        to="/browse"
        className="mt-3 block px-2 text-sm font-semibold text-brand-600 hover:underline"
      >
        See all items
      </Link>
    </div>
  );
}

export default LatestItems;