import { useCallback, useEffect, useRef, useState } from "react";

import { useAuth } from "../context/AuthContext";
import { refreshAccessToken } from "../api/client";
import { isExpired } from "../lib/tokens";

const HEARTBEAT_MS = 25000;
const MAX_RETRY_MS = 15000;
const CLOSE_NOT_ALLOWED = 4401;
// Used only when live delivery is switched off (see VITE_CHAT_TRANSPORT)
const DEFAULT_POLL_MS = 5000;
const TYPING_SEND_MS = 2000;
// Longer than the send interval, so it doesn't flicker while they keep typing
const TYPING_SHOW_MS = 4000;

/** Merge by id so a message that arrives twice (reply and push) shows once. */
function mergeMessages(current, incoming) {
  const byId = new Map(current.map((m) => [m.id, m]));
  for (const m of incoming) byId.set(m.id, m);

  // Ids are creation-ordered, so sorting them sorts by time
  return [...byId.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/**
 * adapter = { load(before) -> { messages, has_more }, send(text) -> message, open() -> WebSocket }.
 * Build it with useMemo so it stays the same object between renders.
 */
export function useChat(adapter) {
  const { token, userId } = useAuth();
  // Some free hosts block WebSockets. Setting VITE_CHAT_TRANSPORT=polling makes the
  // chat check for new messages every few seconds instead of keeping a live connection.
  const polling = import.meta.env.VITE_CHAT_TRANSPORT === "polling";

  const [access, setAccess] = useState("checking"); // checking | allowed | denied | error
  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [connection, setConnection] = useState("connecting"); // connecting | live | offline | closed
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [suspended, setSuspended] = useState(false);
  const [otherReadId, setOtherReadId] = useState(null);
  const [typingName, setTypingName] = useState(null);
  const socketRef = useRef(null);
  const typingSentAt = useRef(0);

  // 1. Load the latest messages. A 403/404 means this person isn't in the chat.
  useEffect(() => {
    let cancelled = false;

    adapter
      .load()
      .then((page) => {
        if (cancelled) return;
        setMessages(page.messages);
        setHasMore(page.has_more);
        setSuspended(Boolean(page.other_suspended));
        setOtherReadId(page.other_read_id ?? null);
        setAccess("allowed");
      })
      .catch((err) => {
        if (cancelled) return;
        setAccess([403, 404].includes(err.response?.status) ? "denied" : "error");
      });

    return () => {
      cancelled = true;
    };
  }, [adapter, reloadKey]);

  // 2. Keep a live connection open, and reconnect if it drops.
  useEffect(() => {
    if (access !== "allowed") return;

    if (polling) {
      const pollMs = Number(import.meta.env.VITE_CHAT_POLL_MS) || DEFAULT_POLL_MS;

      const timer = setInterval(() => {
        // Don't keep a sleeping free server awake for a tab nobody is looking at
        if (document.visibilityState === "hidden") return;

        adapter
          .load()
          .then((page) => {
            setMessages((list) => mergeMessages(list, page.messages));
            setSuspended(Boolean(page.other_suspended));
            setOtherReadId(page.other_read_id ?? null);
          })
          .catch(() => {});
      }, pollMs);

      return () => clearInterval(timer);
    }

    let socket = null;
    let heartbeat = null;
    let retryTimer = null;
    let typingTimer = null;
    let attempts = 0;
    let closedByUs = false;

    function stopTyping() {
      clearTimeout(typingTimer);
      setTypingName(null);
    }

    function connect() {
      socket = adapter.open();
      socketRef.current = socket;

      // The token goes in the first message, never in the URL
      socket.onopen = () => {
        socket.send(JSON.stringify({ type: "auth", token }));
      };

      socket.onmessage = (event) => {
        if (event.data === "pong") return;

        let data;
        try {
          data = JSON.parse(event.data);
        } catch {
          return;
        }

        if (data.type === "ready") {
          attempts = 0;
          setConnection("live");

          // Catch up on anything sent or read while we were disconnected
          adapter
            .load()
            .then((page) => {
              setMessages((list) => mergeMessages(list, page.messages));
              setOtherReadId(page.other_read_id ?? null);
            })
            .catch(() => {});

          heartbeat = setInterval(() => {
            if (socket.readyState === WebSocket.OPEN) socket.send("ping");
          }, HEARTBEAT_MS);
        } else if (data.type === "message") {
          setMessages((list) => mergeMessages(list, [data.message]));
          if (data.message.sender_id !== userId) stopTyping();
        } else if (data.type === "typing" && data.user_id !== userId) {
          clearTimeout(typingTimer);
          setTypingName(data.name);
          typingTimer = setTimeout(stopTyping, TYPING_SHOW_MS);
        } else if (data.type === "read" && data.reader_id !== userId) {
          setOtherReadId(data.message_id);
        }
      };

      socket.onclose = (event) => {
        clearInterval(heartbeat);
        if (closedByUs) return;
        stopTyping();

        if (event.code === CLOSE_NOT_ALLOWED) {
          if (isExpired(token)) {
            // The login token ran out. Get a fresh one; the new token reconnects the chat.
            setConnection("connecting");
            refreshAccessToken().catch(() => setConnection("closed"));
          } else {
            // Rejected on purpose: retrying won't help
            setConnection("closed");
          }
          return;
        }

        setConnection("offline");
        const delay = Math.min(1000 * 2 ** attempts, MAX_RETRY_MS);
        attempts += 1;

        retryTimer = setTimeout(() => {
          setConnection("connecting");
          connect();
        }, delay);
      };
    }

    connect();

    return () => {
      closedByUs = true;
      clearInterval(heartbeat);
      clearTimeout(retryTimer);
      clearTimeout(typingTimer);
      socketRef.current = null;
      socket?.close();
    };
  }, [access, adapter, token, polling, userId]);

  const markRead = useCallback(
    async (messageId) => {
      if (!adapter.markRead) return;
      await adapter.markRead(messageId);
      // Lets the navbar drop its unread dot
      window.dispatchEvent(new Event("chat-read"));
    },
    [adapter]
  );

  // Does nothing when polling: there is no live connection to send it over
  const notifyTyping = useCallback(() => {
    const socket = socketRef.current;
    if (socket?.readyState !== WebSocket.OPEN) return;
    if (Date.now() - typingSentAt.current < TYPING_SEND_MS) return;

    typingSentAt.current = Date.now();
    socket.send("typing");
  }, []);

  async function send(text) {
    try {
      const message = await adapter.send(text);
      setMessages((list) => mergeMessages(list, [message]));
    } catch (err) {
      // They may have been suspended while this chat was open
      if (err.response?.status === 403) {
        adapter
          .load()
          .then((page) => setSuspended(Boolean(page.other_suspended)))
          .catch(() => {});
      }
      throw err;
    }
  }

  async function loadOlder() {
    if (messages.length === 0 || loadingOlder) return;

    setLoadingOlder(true);
    try {
      const page = await adapter.load(messages[0].id);
      setMessages((list) => mergeMessages(list, page.messages));
      setHasMore(page.has_more);
    } finally {
      setLoadingOlder(false);
    }
  }

  function reload() {
    setAccess("checking");
    setReloadKey((k) => k + 1);
  }

  return {
    access,
    messages,
    hasMore,
    connection: polling ? "polling" : connection,
    loadingOlder,
    send,
    loadOlder,
    reload,
    suspended,
    otherReadId,
    markRead,
    typingName,
    notifyTyping,
  };
}