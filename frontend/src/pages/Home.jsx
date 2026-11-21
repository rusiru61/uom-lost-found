import {
  useEffect,
  useState,
} from "react";

import {
  getItems,
} from "../api/items";

import ItemCard from "../components/ItemCard";

function Home() {
  const [items, setItems] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    loadItems();
  }, []);

  async function loadItems() {
    try {
      const data =
        await getItems();

      setItems(
        data.items
      );
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <p>
        Loading items...
      </p>
    );
  }

  return (
    <div>

      <h1
        className="
          text-4xl
          font-bold
          mb-6
        "
      >
        Lost & Found Items
      </h1>

      {items.length === 0 && (
        <div
          className="
            bg-white
            p-8
            rounded-lg
          "
        >
          No items found.
        </div>
      )}

      <div
        className="
          grid
          grid-cols-1
          md:grid-cols-2
          lg:grid-cols-3
          gap-6
        "
      >
        {items.map(
          (item) => (
            <ItemCard
              key={item.id}
              item={item}
            />
          )
        )}
      </div>

    </div>
  );
}

export default Home;