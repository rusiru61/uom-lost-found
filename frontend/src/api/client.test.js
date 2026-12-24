import { describe, expect, it, vi } from "vitest";

import api, { looksLikeSleepingServer } from "./client";
import axios from "axios";
import { afterEach, beforeEach } from "vitest";

const withStatus = (status) =>
  Object.assign(new Error("Request failed"), { response: { status } });

describe("looksLikeSleepingServer", () => {
  it.each([502, 503, 504])("treats a %i response as a sleeping server", (status) => {
    expect(looksLikeSleepingServer(withStatus(status))).toBe(true);
  });

  it("treats a missing response (network or CORS error) as a sleeping server", () => {
    expect(looksLikeSleepingServer(new Error("Network Error"))).toBe(true);
  });

  it.each([401, 404, 500])("does not blame the server for a %i response", (status) => {
    expect(looksLikeSleepingServer(withStatus(status))).toBe(false);
  });

  it("ignores cancelled requests", () => {
    expect(looksLikeSleepingServer({ __CANCEL__: true })).toBe(false);
  });

  it("doesn't blame the server when the browser itself is offline", () => {
    const spy = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);

    expect(looksLikeSleepingServer(new Error("Network Error"))).toBe(false);

    spy.mockRestore();
  });
});

describe("api client", () => {
  it("announces an unreachable server to the page", async () => {
    const heard = vi.fn();
    window.addEventListener("api-unreachable", heard);

    await expect(
      api.get("/items", { adapter: () => Promise.reject(new Error("Network Error")) })
    ).rejects.toThrow();

    expect(heard).toHaveBeenCalledTimes(1);
    window.removeEventListener("api-unreachable", heard);
  });

  it("stays quiet for ordinary API errors", async () => {
    const heard = vi.fn();
    window.addEventListener("api-unreachable", heard);

    await expect(
      api.get("/items", { adapter: () => Promise.reject(withStatus(404)) })
    ).rejects.toThrow();

    expect(heard).not.toHaveBeenCalled();
    window.removeEventListener("api-unreachable", heard);
  });

  it("stays quiet when a save request fails, so forms aren't interrupted", async () => {
    const heard = vi.fn();
    window.addEventListener("api-unreachable", heard);
    const failure = Object.assign(new Error("Network Error"), {
      config: { method: "post" },
    });

    await expect(
      api.post("/items", {}, { adapter: () => Promise.reject(failure) })
    ).rejects.toThrow();

    expect(heard).not.toHaveBeenCalled();
    window.removeEventListener("api-unreachable", heard);
  });
});

function unauthorized(config) {
  return Object.assign(new Error("Unauthorized"), { response: { status: 401 }, config });
}

/** An adapter that answers 401 the first `failures` times, then succeeds. */
function flaky(failures = 1) {
  let calls = 0;
  const sent = [];

  const adapter = async (config) => {
    calls += 1;
    sent.push(config.headers.Authorization);

    if (calls <= failures) throw unauthorized(config);
    return { data: { ok: true }, status: 200, statusText: "OK", headers: {}, config };
  };

  return { adapter, sent };
}

const newTokens = { data: { access_token: "new-access", refresh_token: "new-refresh" } };

describe("renewing an expired login", () => {
  beforeEach(() => {
    localStorage.setItem("access_token", "old-access");
    localStorage.setItem("refresh_token", "old-refresh");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("gets new tokens and repeats the request", async () => {
    const post = vi.spyOn(axios, "post").mockResolvedValue(newTokens);
    const { adapter, sent } = flaky(1);

    const response = await api.get("/me/profile", { adapter });

    expect(response.data).toEqual({ ok: true });
    expect(post).toHaveBeenCalledTimes(1);
    expect(post.mock.calls[0][1]).toEqual({ refresh_token: "old-refresh" });
    expect(sent).toEqual(["Bearer old-access", "Bearer new-access"]);
    expect(localStorage.getItem("refresh_token")).toBe("new-refresh");
  });

  it("doesn't try to renew anything when a sign-in is refused", async () => {
    const post = vi.spyOn(axios, "post");
    const adapter = async (config) => {
      throw unauthorized(config);
    };

    await expect(api.post("/auth/login", {}, { adapter })).rejects.toMatchObject({
      response: { status: 401 },
    });
    expect(post).not.toHaveBeenCalled();
  });

  it("logs you out when the server refuses the renewal", async () => {
    vi.spyOn(axios, "post").mockRejectedValue({ response: { status: 401 } });
    const expired = vi.fn();
    window.addEventListener("auth-expired", expired);

    await expect(api.get("/me/profile", { adapter: flaky(1).adapter })).rejects.toMatchObject({
      response: { status: 401 },
    });

    expect(localStorage.getItem("access_token")).toBeNull();
    expect(localStorage.getItem("refresh_token")).toBeNull();
    expect(expired).toHaveBeenCalledTimes(1);
    window.removeEventListener("auth-expired", expired);
  });

  it("keeps you logged in when the renewal fails because of a bad connection", async () => {
    vi.spyOn(axios, "post").mockRejectedValue(new Error("Network Error"));

    await expect(api.get("/me/profile", { adapter: flaky(1).adapter })).rejects.toThrow();

    expect(localStorage.getItem("refresh_token")).toBe("old-refresh");
  });

  it("shares one renewal between requests that fail together", async () => {
    const post = vi.spyOn(axios, "post").mockResolvedValue(newTokens);
    const first = flaky(1);
    const second = flaky(1);

    await Promise.all([
      api.get("/a", { adapter: first.adapter }),
      api.get("/b", { adapter: second.adapter }),
    ]);

    expect(post).toHaveBeenCalledTimes(1);
    expect(first.sent[1]).toBe("Bearer new-access");
    expect(second.sent[1]).toBe("Bearer new-access");
  });

  it("only repeats a request once", async () => {
    const post = vi.spyOn(axios, "post").mockResolvedValue(newTokens);
    const { adapter, sent } = flaky(5);

    await expect(api.get("/me/profile", { adapter })).rejects.toMatchObject({
      response: { status: 401 },
    });

    expect(post).toHaveBeenCalledTimes(1);
    expect(sent).toHaveLength(2);
  });
});