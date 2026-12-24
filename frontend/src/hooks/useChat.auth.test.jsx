import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { refreshAccessToken } from "../api/client";
import { AuthProvider } from "../context/AuthContext";
import { makeToken } from "../test/helpers";
import { useChat } from "./useChat";

vi.mock("../api/client", () => ({ default: {}, refreshAccessToken: vi.fn() }));

const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>;

afterEach(() => {
  vi.unstubAllEnvs();
});

/** Opens a chat, then has the server turn the connection away. */
async function refuseTheConnection() {
  vi.stubEnv("VITE_CHAT_TRANSPORT", "websocket");

  const socket = { send: vi.fn(), close: vi.fn(), readyState: 1 };
  const adapter = {
    load: vi.fn().mockResolvedValue({ messages: [], has_more: false }),
    send: vi.fn(),
    open: vi.fn(() => socket),
  };

  const { result } = renderHook(() => useChat(adapter), { wrapper });
  await waitFor(() => expect(adapter.open).toHaveBeenCalledTimes(1));

  act(() => socket.onclose({ code: 4401 }));
  return result;
}

describe("chat connection and login tokens", () => {
  it("gets a fresh login token when the server refuses an expired one", async () => {
    localStorage.setItem("access_token", makeToken("u1", -60));
    localStorage.setItem("refresh_token", "refresh-abc");
    refreshAccessToken.mockResolvedValue("new-token");

    const result = await refuseTheConnection();

    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(result.current.connection).toBe("connecting");
  });

  it("stops trying when a valid login token is refused", async () => {
    localStorage.setItem("access_token", makeToken("u1", 3600));

    const result = await refuseTheConnection();

    expect(refreshAccessToken).not.toHaveBeenCalled();
    expect(result.current.connection).toBe("closed");
  });
});