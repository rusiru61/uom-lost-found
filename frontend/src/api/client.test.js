import { describe, expect, it, vi } from "vitest";

import api, { looksLikeSleepingServer } from "./client";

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