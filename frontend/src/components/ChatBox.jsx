import { useEffect, useRef, useState } from "react";

import { useAuth } from "../context/AuthContext";
import { useMarkSeen } from "../hooks/useMarkSeen";
import { getErrorMessage } from "../lib/errors";
import { formatDateTime } from "../lib/format";
import MessageMenu from "./MessageMenu";
import Button from "./ui/Button";
import { ErrorState } from "./ui/EmptyState";
import { Textarea } from "./ui/Field";
import Skeleton from "./ui/Skeleton";
import { useToast } from "./ui/Toast";

const STATUS = {
  live: { label: "Live", dot: "bg-found" },
  connecting: { label: "Connecting...", dot: "bg-amber-400" },
  offline: { label: "Reconnecting...", dot: "bg-amber-400" },
  closed: { label: "Offline", dot: "bg-gray-400" },
  polling: { label: "Updates every few seconds", dot: "bg-found" },
};

/** `chat` is what the useChat hook returns. */
function ChatBox({ chat, title = "Chat" }) {
  const toast = useToast();
  const { userId } = useAuth();
  const {
    access,
    messages,
    hasMore,
    connection,
    loadingOlder,
    send,
    loadOlder,
    reload,
    suspended,
    otherReadId,
    markRead,
    typingName,
    notifyTyping,
  } = chat;

  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const boxRef = useRef(null);

  const lastId = messages.length ? messages[messages.length - 1].id : null;
  const lastMine = messages.findLast((m) => m.sender_id === userId);
  const lastTheirs = messages.findLast((m) => m.sender_id !== userId);
  // Ids are creation-ordered, so "read up to here" is a simple comparison
  const seenId = lastMine && otherReadId >= lastMine.id ? lastMine.id : null;

  useMarkSeen(boxRef, lastTheirs?.id, markRead);

  // Jump to the newest message when one arrives (not when loading older ones)
  useEffect(() => {
    const box = boxRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [lastId, access]);

  async function submit(e) {
    e?.preventDefault();

    const value = text.trim();
    if (!value || sending) return;

    setSending(true);
    try {
      await send(value);
      setText("");
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't send your message. Try again."));
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  function handleLoadOlder() {
    loadOlder().catch((err) =>
      toast.error(getErrorMessage(err, "Couldn't load earlier messages."))
    );
  }

  if (access === "denied") return null;

  if (access === "error") return <ErrorState onRetry={reload} />;

  if (access === "checking") {
    return <Skeleton className="h-72 w-full rounded-card" />;
  }

  const status = STATUS[connection];

  return (
    <section className="rounded-card border border-line bg-white p-6 md:p-8">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold tracking-tight">{title}</h2>
        <span className="flex items-center gap-2 text-xs font-semibold text-muted">
          <span className={`h-2 w-2 rounded-full ${status.dot}`} />
          {status.label}
        </span>
      </div>

      <div
        ref={boxRef}
        className={`mt-4 overflow-y-auto rounded-2xl border border-line p-3 ${
          messages.length === 0 ? "h-36" : "h-80"
        }`}
      >
        {hasMore && (
          <div className="mb-3 text-center">
            <Button
              variant="ghost"
              size="sm"
              disabled={loadingOlder}
              onClick={handleLoadOlder}
            >
              {loadingOlder ? "Loading..." : "Load earlier messages"}
            </Button>
          </div>
        )}

        {messages.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">
            No messages yet. Say hello and agree on where to meet.
          </p>
        ) : (
          <ul className="space-y-2">
            {messages.map((m) => {
              const mine = m.sender_id === userId;
              return (
                <li
                  key={m.id}
                  // Reversed for my own, which puts them on the right
                  className={`group flex flex-wrap items-center gap-1 ${
                    mine ? "flex-row-reverse" : ""
                  }`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${
                      mine ? "bg-brand-500 text-white" : "bg-cream text-ink"
                    }`}
                  >
                    <p
                      className={`whitespace-pre-wrap break-words ${
                        m.removed ? "italic opacity-70" : ""
                      }`}
                    >
                      {m.text}
                    </p>
                    <p
                      className={`mt-1 text-[11px] ${
                        mine ? "text-white/70" : "text-muted"
                      }`}
                    >
                      {formatDateTime(m.created_at)}
                    </p>
                  </div>
                  {!m.removed && <MessageMenu message={m} mine={mine} />}
                  {m.id === seenId && (
                    <p className="w-full text-right text-[11px] text-muted">Seen</p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Always present, so screen readers hear it and nothing jumps */}
      <p aria-live="polite" className="mt-1 h-4 text-xs text-muted">
        {typingName ? `${typingName} is typing...` : ""}
      </p>

      {suspended ? (
        <p role="status" className="mt-3 rounded-2xl bg-cream px-4 py-3 text-sm">
          This account is no longer available, so you can't send new messages.
        </p>
      ) : (
        <form onSubmit={submit} className="mt-3 flex items-end gap-2">
          <Textarea
            aria-label="Write a message"
            rows={2}
            maxLength={1000}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (e.target.value.trim()) notifyTyping?.();
            }}
            onKeyDown={handleKeyDown}
            placeholder="Write a message"
          />
          <Button type="submit" disabled={sending || !text.trim()}>
            {sending ? "Sending..." : "Send"}
          </Button>
        </form>
      )}

      <p className="mt-3 text-xs text-muted">
        Only you and the other person can see this chat. Meet in a public spot on
        campus.
      </p>
    </section>
  );
}

export default ChatBox;