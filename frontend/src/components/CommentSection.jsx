import {
  useEffect,
  useState,
} from "react";

import {
  createComment,
  getComments,
} from "../api/comments";

function CommentSection({
  itemId,
}) {
  const [comments, setComments] =
    useState([]);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [submitting, setSubmitting] =
    useState(false);

  useEffect(() => {
    loadComments();
  }, [itemId]);

  async function loadComments() {
    try {
      const data =
        await getComments(
          itemId
        );

      setComments(
        data.items
      );
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(
    e
  ) {
    e.preventDefault();

    setError("");
    setSuccess("");
    setSubmitting(true);

    try {
      await createComment(
        itemId,
        {
          message,
        }
      );

      setMessage("");

      setSuccess(
        "Comment added successfully."
      );

      await loadComments();
    } catch (err) {
      setError(
        err.response?.data
          ?.detail ||
          "Failed to add comment"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mt-10">

      <h2 className="text-2xl font-bold mb-4">
        Comments
      </h2>

      <form
        onSubmit={
          handleSubmit
        }
        className="mb-6"
      >
        <textarea
          value={message}
          onChange={(e) =>
            setMessage(
              e.target.value
            )
          }
          placeholder="Write a comment..."
          className="
            w-full
            border
            rounded
            p-3
            mb-3
          "
          rows="4"
        />

        <button
          disabled={
            submitting ||
            !message.trim()
          }
          className="
            bg-blue-600
            hover:bg-blue-700
            text-white
            px-5
            py-3
            rounded
            disabled:opacity-70
            disabled:cursor-not-allowed
            transition
          "
        >
          {submitting
            ? "Posting..."
            : "Add Comment"}
        </button>
      </form>

      {error && (
        <div
          className="
            mb-4
            p-3
            rounded
            bg-red-100
            text-red-700
          "
        >
          {error}
        </div>
      )}

      {success && (
        <div
          className="
            mb-4
            p-3
            rounded
            bg-green-100
            text-green-700
          "
        >
          {success}
        </div>
      )}

      {loading && (
        <p>
          Loading comments...
        </p>
      )}

      {!loading &&
        comments.length === 0 && (
          <div
            className="
              bg-white
              p-5
              rounded
              shadow
            "
          >
            No comments yet.
          </div>
        )}

      <div className="space-y-4">
        {comments.map(
          (comment) => (
            <div
              key={comment.id}
              className="
                bg-white
                shadow
                rounded
                p-4
              "
            >
              <p>
                {comment.message}
              </p>

              <p
                className="
                  text-sm
                  text-gray-500
                  mt-2
                "
              >
                {new Date(
                  comment.created_at
                ).toLocaleString()}
              </p>
            </div>
          )
        )}
      </div>

    </div>
  );
}

export default CommentSection;