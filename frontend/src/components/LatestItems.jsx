import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { getItems } from "../api/items";
import ItemCard from "./ItemCard";

/** Newest real items as a full-width row. Renders nothing if there are none. */
function LatestItems() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    let cancelled = false;

    getItems({ page: 1, page_size: 3, sort: "newest" })
      .then((data) => {
        if (!cancelled) setItems(data.items);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <section className="px-6 pb-10 md:px-10">
      <div className="mb-5 flex items-end justify-between">
        <h2 className="text-2xl font-extrabold tracking-tight">
          Recently posted
        </h2>
        <Link
          to="/browse"
          className="text-sm font-semibold text-brand-600 hover:underline"
        >
          See all items
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 md:gap-6 [&>*:nth-child(3)]:hidden md:[&>*:nth-child(3)]:block">
        {items.map((item) => (
          <ItemCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}

export default LatestItems;