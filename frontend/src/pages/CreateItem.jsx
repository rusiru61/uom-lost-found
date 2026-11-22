import {
  useState,
} from "react";

import {
  useNavigate,
} from "react-router-dom";

import {
  createItem,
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

  const [error, setError] =
    useState("");

  async function handleSubmit(
    e
  ) {
    e.preventDefault();

    try {
      await createItem(
        form
      );

      navigate("/");
    } catch (err) {
      setError(
        err.response?.data
          ?.detail ||
          "Failed to create item"
      );
    }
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
          <option>
            EOE
          </option>

          <option>
            E1
          </option>

          <option>
            E2
          </option>

          <option>
            Library
          </option>

          <option>
            Canteen
          </option>

          <option>
            Hostel
          </option>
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

        <button
          className="
            bg-blue-600
            text-white
            px-6
            py-3
            rounded
          "
        >
          Create Item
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