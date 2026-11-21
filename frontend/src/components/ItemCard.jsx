import {
  Link,
} from "react-router-dom";

function ItemCard({
  item,
}) {
  return (
    <Link
      to={`/items/${item.id}`}
      className="
        block
        bg-white
        rounded-lg
        shadow
        hover:shadow-lg
        transition
        overflow-hidden
      "
    >
      {item.image_url && (
        <img
          src={item.image_url}
          alt={item.title}
          className="
            w-full
            h-48
            object-cover
          "
        />
      )}

      <div className="p-4">

        <h2 className="font-bold text-lg">
          {item.title}
        </h2>

        <p className="text-gray-500">
          {item.location}
        </p>

        <div className="mt-3">

          <span
            className="
              px-2
              py-1
              rounded
              text-sm
              bg-blue-100
              text-blue-700
            "
          >
            {item.status}
          </span>

        </div>

      </div>
    </Link>
  );
}

export default ItemCard;