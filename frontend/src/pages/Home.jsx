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

  const [pagination, setPagination] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [search, setSearch] =
    useState("");

  const [page, setPage] =
    useState(1);

  const [location, setLocation] =
    useState("");

  const [status, setStatus] =
    useState("");

  const [sort, setSort] =
    useState("newest");

  useEffect(() => {
    loadItems();
  }, [page]);

  async function loadItems(
    filters = {}
  ) {
    try {
      setLoading(true);

      const data =
        await getItems({
          page,
          page_size: 9,
          ...filters,
        });

      setItems(
        data.items
      );

      setPagination(
        data
      );
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSearch(
    e
  ) {
    e.preventDefault();

    setPage(1);

    const params = {
      page: 1,
      page_size: 9,
      sort,
    };

    if (
      search.trim()
    ) {
      params.search =
        search;
    }

    if (location) {
      params.location =
        location;
    }

    if (status) {
      params.status =
        status;
    }

    await loadItems(
      params
    );
  }

  async function handleReset() {
    setSearch("");
    setLocation("");
    setStatus("");
    setSort("newest");
    setPage(1);

    await loadItems({
      page: 1,
      page_size: 9,
    });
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

      <form
        onSubmit={
          handleSearch
        }
        className="
          bg-white
          rounded-lg
          shadow
          p-5
          mb-8
        "
      >
        <div
          className="
            grid
            md:grid-cols-4
            gap-4
          "
        >
          <input
            value={search}
            onChange={(e) =>
              setSearch(
                e.target.value
              )
            }
            placeholder="Search items..."
            className="
              border
              rounded
              p-3
            "
          />

          <select
            value={
              location
            }
            onChange={(e) =>
              setLocation(
                e.target.value
              )
            }
            className="
              border
              rounded
              p-3
            "
          >
            <option value="">
              All Locations
            </option>

            <option value="EOE">
              EOE
            </option>

            <option value="E1">
              E1
            </option>

            <option value="E2">
              E2
            </option>

            <option value="Library">
              Library
            </option>

            <option value="Canteen">
              Canteen
            </option>

            <option value="Hostel">
              Hostel
            </option>
          </select>

          <select
            value={status}
            onChange={(e) =>
              setStatus(
                e.target.value
              )
            }
            className="
              border
              rounded
              p-3
            "
          >
            <option value="">
              All Status
            </option>

            <option value="lost">
              Lost
            </option>

            <option value="found">
              Found
            </option>

            <option value="resolved">
              Resolved
            </option>
          </select>

          <select
            value={sort}
            onChange={(e) =>
              setSort(
                e.target.value
              )
            }
            className="
              border
              rounded
              p-3
            "
          >
            <option value="newest">
              Newest
            </option>

            <option value="oldest">
              Oldest
            </option>
          </select>
        </div>

        <div
          className="
            flex
            gap-3
            mt-4
          "
        >
          <button
            className="
              bg-blue-600
              hover:bg-blue-700
              text-white
              px-5
              py-3
              rounded
            "
          >
            Search
          </button>

          <button
            type="button"
            onClick={
              handleReset
            }
            className="
              bg-gray-200
              hover:bg-gray-300
              px-5
              py-3
              rounded
            "
          >
            Reset
          </button>
        </div>
      </form>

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

      {pagination && (
        <div
          className="
            flex
            justify-center
            items-center
            gap-4
            mt-10
          "
        >
          <button
            disabled={
              !pagination.has_previous
            }
            onClick={() =>
              setPage(
                pagination.previous_page
              )
            }
            className="
              px-4
              py-2
              rounded
              border
              disabled:opacity-50
              disabled:cursor-not-allowed
            "
          >
            Previous
          </button>

          <span
            className="
              font-medium
            "
          >
            Page {pagination.page}
            {" / "}
            {pagination.total_pages}
          </span>

          <button
            disabled={
              !pagination.has_next
            }
            onClick={() =>
              setPage(
                pagination.next_page
              )
            }
            className="
              px-4
              py-2
              rounded
              border
              disabled:opacity-50
              disabled:cursor-not-allowed
            "
          >
            Next
          </button>
        </div>
      )}

    </div>
  );
}

export default Home;