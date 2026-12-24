import { describe, expect, it } from "vitest";

import { makeToken } from "../test/helpers";
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  isExpired,
  parseToken,
  saveTokens,
} from "./tokens";

describe("tokens", () => {
  it("reads the user id out of a login token", () => {
    expect(parseToken(makeToken("abc123"))).toMatchObject({ sub: "abc123" });
  });

  it("returns nothing for text that isn't a token", () => {
    expect(parseToken("nonsense")).toBeNull();
    expect(parseToken(null)).toBeNull();
  });

  it("knows when a token has run out", () => {
    expect(isExpired(makeToken("a", -60))).toBe(true);
    expect(isExpired(makeToken("a", 3600))).toBe(false);
    expect(isExpired("nonsense")).toBe(true);
  });

  it("saves and clears both tokens", () => {
    saveTokens("access-1", "refresh-1");
    expect(getAccessToken()).toBe("access-1");
    expect(getRefreshToken()).toBe("refresh-1");

    clearTokens();
    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
  });

  it("keeps the refresh token when only an access token is saved", () => {
    saveTokens("access-1", "refresh-1");
    saveTokens("access-2");

    expect(getRefreshToken()).toBe("refresh-1");
  });
});