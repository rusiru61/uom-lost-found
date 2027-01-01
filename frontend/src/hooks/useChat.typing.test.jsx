import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AuthProvider } from "../context/AuthContext";
import { makeToken } from "../test/helpers";
import { useChat } from "./useChat";

const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>;

async function connect() {
  const socket = { send: vi.fn(), close: vi.fn(), readyState: 1 };
  const adapter = {
    load: vi.fn().mockResolvedValue({ messages: [], has_more: false }),
    send: vi.fn(),
    open: vi.fn(() => socket),
  };
  const { result } = renderHook(() => useChat(adapter), { wrapper });
  await waitFor(() => expect(adapter.open).toHaveBeenCalled());

  const receive = (data) =>
    act(() => socket.onmessage({ data: JSON.stringify(data) }));

  return { socket, result, receive };
}

describe("useChat typing", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_CHAT_TRANSPORT", "websocket");
    localStorage.setItem("access_token", makeToken("me"));
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it("shows who is typing, then clears it", async () => {
    const { result, receive } = await connect();

    receive({ type: "typing", user_id: "them", name: "Kasun" });
    expect(result.current.typingName).toBe("Kasun");

    act(() => vi.advanceTimersByTime(4100));
    expect(result.current.typingName).toBeNull();
  });

  it("ignores your own typing", async () => {
    const { result, receive } = await connect();

    receive({ type: "typing", user_id: "me", name: "Nimal" });

    expect(result.current.typingName).toBeNull();
  });

  it("sends at most one signal every two seconds", async () => {
    const { socket, result } = await connect();

    act(() => {
      result.current.notifyTyping();
      result.current.notifyTyping();
    });
    expect(socket.send).toHaveBeenCalledTimes(1);

    act(() => vi.advanceTimersByTime(2100));
    act(() => result.current.notifyTyping());
    expect(socket.send).toHaveBeenCalledTimes(2);
  });
});