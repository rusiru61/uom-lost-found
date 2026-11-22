import {
  useState,
} from "react";

import {
  createClaim,
} from "../api/claims";

function ClaimForm({
  itemId,
}) {
  const [proof, setProof] =
    useState("");

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  async function handleSubmit(
    e
  ) {
    e.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      await createClaim(
        itemId,
        {
          proof,
        }
      );

      setProof("");

      setSuccess(
        "Claim submitted successfully."
      );
    } catch (err) {
      setError(
        err.response?.data
          ?.detail ||
          "Failed to submit claim"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="
        mt-10
        bg-white
        rounded-lg
        shadow
        p-6
      "
    >
      <h2 className="text-2xl font-bold mb-4">
        Submit Ownership Claim
      </h2>

      <p className="text-gray-600 mb-4">
        Explain why this item belongs
        to you. Include identifying
        details only the real owner
        would know.
      </p>

      <form
        onSubmit={
          handleSubmit
        }
      >
        <textarea
          value={proof}
          onChange={(e) =>
            setProof(
              e.target.value
            )
          }
          rows="5"
          className="
            w-full
            border
            rounded
            p-3
            mb-4
          "
          placeholder="Example: There is a scratch near the battery cover and my initials are written inside."
        />

        <button
          disabled={
            loading ||
            !proof.trim()
          }
          className="
            bg-green-600
            hover:bg-green-700
            text-white
            px-5
            py-3
            rounded
            disabled:opacity-70
          "
        >
          {loading
            ? "Submitting..."
            : "Submit Claim"}
        </button>
      </form>

      {error && (
        <div
          className="
            mt-4
            bg-red-100
            text-red-700
            rounded
            p-3
          "
        >
          {error}
        </div>
      )}

      {success && (
        <div
          className="
            mt-4
            bg-green-100
            text-green-700
            rounded
            p-3
          "
        >
          {success}
        </div>
      )}
    </div>
  );
}

export default ClaimForm;