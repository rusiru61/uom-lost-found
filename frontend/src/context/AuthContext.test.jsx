import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { makeToken } from "../test/helpers";
import { AuthProvider, useAuth } from "./AuthContext";

const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>;

describe("AuthContext", () => {
  it("starts logged out when there is no saved token", () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.userId).toBeNull();
  });

  it("restores the user from a saved token on startup", () => {
    localStorage.setItem("access_token", makeToken("abc123"));

    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.userId).toBe("abc123");
  });

  it("treats an expired token as logged out and removes it", () => {
    localStorage.setItem("access_token", makeToken("abc123", -60));

    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.isAuthenticated).toBe(false);
    expect(localStorage.getItem("access_token")).toBeNull();
  });

  it("saves the token and updates the user on login", () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    const token = makeToken("new-user");

    act(() => result.current.login(token));

    expect(result.current.userId).toBe("new-user");
    expect(localStorage.getItem("access_token")).toBe(token);
  });

  it("clears everything on logout", () => {
    localStorage.setItem("access_token", makeToken("abc123"));
    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => result.current.logout());

    expect(result.current.isAuthenticated).toBe(false);
    expect(localStorage.getItem("access_token")).toBeNull();
  });
});