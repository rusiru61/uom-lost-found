import {
  useState,
} from "react";

import {
  useNavigate,
} from "react-router-dom";

import {
  createItem,
  uploadItemImage,
} from "../api/items";

function CreateItem() {
  const navigate =
    useNavigate();

  const [form, setForm] =
    useState({
      title: "",
      description: "",
      category: "",
      location: "EOE",
      status: "lost",
    });

  const [image, setImage] =
    useState(null);

  const [preview, setPreview] =
    useState(null);

  const [error, setError] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  async function handleSubmit(
    e
  ) {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      const item =
        await createItem(
          form
        );

      if (
        image &&
        item.item_id
      ) {
        await uploadItemImage(
          item.item_id,
          image
        );
      }

      navigate("/");
    } catch (err) {
      setError(
        err.response?.data
          ?.detail ||
          "Failed to create item"
      );
    } finally {
      setLoading(false);
    }
  }

  function handleImageChange(
    e
  ) {
    const file =
      e.target.files[0];

    if (!file) {
      return;
    }

    setImage(file);

    setPreview(
      URL.createObjectURL(
        file
      )
    );
  }

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-lg shadow p-6">

      <h1 className="text-3xl font-bold mb-6">
        Create Item
      </h1>

      <form
        onSubmit={
          handleSubmit
        }
        className="space-y-4"
      >
        <input
          className="w-full border p-3 rounded"
          placeholder="Title"
          value={form.title}
          onChange={(e) =>
            setForm({
              ...form,
              title:
                e.target.value,
            })
          }
        />

        <textarea
          className="w-full border p-3 rounded"
          rows="5"
          placeholder="Description"
          value={
            form.description
          }
          onChange={(e) =>
            setForm({
              ...form,
              description:
                e.target.value,
            })
          }
        />

        <input
          className="w-full border p-3 rounded"
          placeholder="Category"
          value={form.category}
          onChange={(e) =>
            setForm({
              ...form,
              category:
                e.target.value,
            })
          }
        />

        <select
          className="w-full border p-3 rounded"
          value={form.location}
          onChange={(e) =>
            setForm({
              ...form,
              location:
                e.target.value,
            })
          }
        >
          <option>EOE</option>
          <option>E1</option>
          <option>E2</option>
          <option>Library</option>
          <option>Canteen</option>
          <option>Hostel</option>
        </select>

        <select
          className="w-full border p-3 rounded"
          value={form.status}
          onChange={(e) =>
            setForm({
              ...form,
              status:
                e.target.value,
            })
          }
        >
          <option value="lost">
            Lost
          </option>

          <option value="found">
            Found
          </option>
        </select>

        <div>
          <label className="block mb-2 font-medium">
            Item Image
          </label>

          <input
            id="item-image"
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            className="hidden"
          />

          <label
            htmlFor="item-image"
            className="
              inline-flex
              items-center
              justify-center
              bg-blue-600
              hover:bg-blue-700
              text-white
              px-4
              py-3
              rounded
              cursor-pointer
              transition
              font-medium
            "
          >
            Choose Image
          </label>

          <span className="ml-3 text-gray-600">
            {image
              ? image.name
              : "No file selected"}
          </span>
        </div>

        {preview && (
          <img
            src={preview}
            alt="Preview"
            className="
              w-full
              h-64
              object-cover
              rounded
              border
            "
          />
        )}

        <button
          disabled={loading}
          className="
            w-full
            bg-green-600
            hover:bg-green-700
            text-white
            py-3
            rounded
            cursor-pointer
            transition
            disabled:opacity-70
            disabled:cursor-not-allowed
            font-medium
          "
        >
          {loading
            ? "Creating..."
            : "Create Item"}
        </button>

      </form>

      {error && (
        <p className="mt-4 text-red-600">
          {error}
        </p>
      )}

    </div>
  );
}

export default CreateItem;