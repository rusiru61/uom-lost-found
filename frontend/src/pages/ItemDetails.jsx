import {
  useEffect,
  useState,
} from "react";

import {
  useParams,
} from "react-router-dom";

import {
  getItem,
} from "../api/items";

import CommentSection from "../components/CommentSection";
import ClaimForm from "../components/ClaimForm";
import ClaimReviewPanel from "../components/ClaimReviewPanel";

function ItemDetails() {
  const { itemId } =
    useParams();

  const [item, setItem] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    loadItem();
  }, [itemId]);

  async function loadItem() {
    try {
      const data =
        await getItem(
          itemId
        );

      setItem(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <p>
        Loading item...
      </p>
    );
  }

  if (!item) {
    return (
      <p>
        Item not found.
      </p>
    );
  }

  return (
    <div
      className="
        bg-white
        rounded-lg
        shadow
        overflow-hidden
      "
    >
      {item.image_url && (
        <img
          src={item.image_url}
          alt={item.title}
          className="
            w-full
            h-96
            object-cover
          "
        />
      )}

      <div className="p-6">

        <h1
          className="
            text-3xl
            font-bold
            mb-3
          "
        >
          {item.title}
        </h1>

        <div className="mb-4">
          <span
            className="
              bg-blue-100
              text-blue-700
              px-3
              py-1
              rounded
            "
          >
            {item.status}
          </span>
        </div>

        <p className="mb-3">
          <strong>
            Location:
          </strong>{" "}
          {item.location}
        </p>

        <p className="mb-3">
          <strong>
            Category:
          </strong>{" "}
          {item.category}
        </p>

        <p>
          {item.description}
        </p>

      </div>
      
      <ClaimForm
        itemId={itemId}
      />

      <ClaimReviewPanel
        itemId={itemId}
      />

      <CommentSection
        itemId={itemId}
      />
    </div>
  );
}

export default ItemDetails;