import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AuthProvider } from "../context/AuthContext";
import { useChat } from "./useChat";

const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>;

const message = (id, text) => ({
  id,
  sender_id: "them",
  text,
  created_at: "2026-01-05T10:00:00+00:00",
});

/** A fake chat backend. Each call to load() returns the next page, then repeats the last. */
function makeAdapter(pages) {
  const load = vi.fn();
  pages.forEach((messages) =>
    load.mockResolvedValueOnce({ messages, has_more: false })
  );
  load.mockResolvedValue({ messages: pages[pages.length - 1], has_more: false });

  return { load, send: vi.fn(), open: vi.fn() };
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("useChat", () => {
  it("polls for new messages instead of opening a WebSocket when polling is on", async () => {
    vi.stubEnv("VITE_CHAT_TRANSPORT", "polling");
    vi.stubEnv("VITE_CHAT_POLL_MS", "20");
    const adapter = makeAdapter([
      [message("1", "Hi")],
      [message("1", "Hi"), message("2", "Are you there?")],
    ]);

    const { result } = renderHook(() => useChat(adapter), { wrapper });

    await waitFor(() => expect(result.current.messages).toHaveLength(2));
    expect(result.current.connection).toBe("polling");
    expect(adapter.open).not.toHaveBeenCalled();
  });

  it("opens the live connection by default", async () => {
    vi.stubEnv("VITE_CHAT_TRANSPORT", "websocket");
    const adapter = makeAdapter([[message("1", "Hi")]]);
    adapter.open.mockReturnValue({ send: vi.fn(), close: vi.fn(), readyState: 1 });

    const { result } = renderHook(() => useChat(adapter), { wrapper });

    await waitFor(() => expect(adapter.open).toHaveBeenCalledTimes(1));
    expect(result.current.connection).toBe("connecting");
  });

  it("never connects for people who aren't in the chat", async () => {
    vi.stubEnv("VITE_CHAT_TRANSPORT", "websocket");
    const adapter = makeAdapter([[]]);
    adapter.load.mockReset();
    adapter.load.mockRejectedValue({ response: { status: 403 } });

    const { result } = renderHook(() => useChat(adapter), { wrapper });

    await waitFor(() => expect(result.current.access).toBe("denied"));
    expect(adapter.open).not.toHaveBeenCalled();
  });
});