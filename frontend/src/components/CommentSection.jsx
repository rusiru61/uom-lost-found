import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { createComment, getComments } from "../api/comments";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../lib/errors";
import { formatDateTime } from "../lib/format";
import Button from "./ui/Button";
import { ErrorState } from "./ui/EmptyState";
import { Textarea } from "./ui/Field";
import Skeleton from "./ui/Skeleton";
import { useToast } from "./ui/Toast";
import { reportComment } from "../api/reports";
import ReportButton from "./ReportButton";

const PAGE_SIZE = 10;

function CommentSection({ itemId, closed = false }) {
  const { isAuthenticated, userId } = useAuth();
  const toast = useToast();

  const [comments, setComments] = useState([]);
  const [nextPage, setNextPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    getComments(itemId, { page: 1, page_size: PAGE_SIZE })
      .then((data) => {
        if (cancelled) return;
        setComments(data.items);
        setNextPage(data.has_next ? data.next_page : null);
        setFailed(false);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [itemId, reloadKey]);

  async function loadMore() {
    setLoadingMore(true);
    try {
      const data = await getComments(itemId, {
        page: nextPage,
        page_size: PAGE_SIZE,
      });
      setComments((list) => [...list, ...data.items]);
      setNextPage(data.has_next ? data.next_page : null);
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't load more comments."));
    } finally {
      setLoadingMore(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!message.trim()) return;

    setSubmitting(true);
    try {
      await createComment(itemId, { message: message.trim() });
      setMessage("");
      toast.success("Comment posted");
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't post your comment. Try again."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="rounded-card border border-line bg-white p-6 md:p-8">
      <h2 className="text-xl font-bold tracking-tight">Comments</h2>

      {closed ? (
        <p className="mt-2 text-sm text-muted">
          Comments are closed because this item is resolved.
        </p>
      ) : isAuthenticated ? (
        <form onSubmit={handleSubmit} className="mt-4">
          <Textarea
            aria-label="Write a comment"
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Ask a question or share a detail about this item"
          />
          <Button
            type="submit"
            size="sm"
            className="mt-3"
            disabled={submitting || !message.trim()}
          >
            {submitting ? "Posting..." : "Post comment"}
          </Button>
        </form>
      ) : (
        <p className="mt-2 text-sm text-muted">
          <Link to="/login" className="font-semibold text-brand-600 hover:underline">
            Log in
          </Link>{" "}
          to join the conversation.
        </p>
      )}

      <div className="mt-6">
        {failed ? (
          <ErrorState
            text="We couldn't load the comments."
            onRetry={() => {
              setFailed(false);
              setLoading(true);
              setReloadKey((k) => k + 1);
            }}
          />
        ) : loading && comments.length === 0 ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : comments.length === 0 ? (
          <p className="text-sm text-muted">
            {closed ? "No comments were posted." : "No comments yet. Ask a question about this item."}
          </p>
        ) : (
          <>
            <ul className="space-y-3">
              {comments.map((c) => (
                <li key={c.id} className="rounded-2xl bg-cream px-4 py-3">
                  {c.hidden && (
                    <p className="mb-1 text-xs font-semibold text-amber-700">
                      Hidden from others while an admin checks it
                    </p>
                  )}
                  <p className="whitespace-pre-line text-sm">{c.message}</p>
                  <p className="mt-1.5 text-xs text-muted">
                    {formatDateTime(c.created_at)}
                  </p>
                  {isAuthenticated && c.user_id !== userId && (
                    <div className="mt-1">
                      <ReportButton
                        send={(payload) => reportComment(itemId, c.id, payload)}
                      />
                    </div>
                  )}
                </li>
              ))}
            </ul>

            {nextPage && (
              <Button
                variant="secondary"
                size="sm"
                className="mt-4"
                disabled={loadingMore}
                onClick={loadMore}
              >
                {loadingMore ? "Loading..." : "Load more"}
              </Button>
            )}
          </>
        )}
      </div>
    </section>
  );
}

export default CommentSection;