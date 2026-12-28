import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { logoutSession } from "../api/auth";
import { makeToken } from "../test/helpers";
import { AuthProvider, useAuth } from "./AuthContext";
import { forgetThisDevice } from "../lib/push";

vi.mock("../api/auth", () => ({ logoutSession: vi.fn() }));
vi.mock("../lib/push", () => ({ forgetThisDevice: vi.fn() }));

const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>;

beforeEach(() => {
  logoutSession.mockResolvedValue({});
  forgetThisDevice.mockResolvedValue();
});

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

  it("stays logged in with an expired access token when a refresh token can replace it", () => {
    localStorage.setItem("access_token", makeToken("abc123", -60));
    localStorage.setItem("refresh_token", "refresh-abc");

    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.userId).toBe("abc123");
    expect(localStorage.getItem("refresh_token")).toBe("refresh-abc");
  });

  it("saves both tokens on login", () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => result.current.login(makeToken("new-user"), "refresh-abc"));

    expect(localStorage.getItem("refresh_token")).toBe("refresh-abc");
  });

  it("removes both tokens on logout and tells the server", () => {
    localStorage.setItem("access_token", makeToken("abc123"));
    localStorage.setItem("refresh_token", "refresh-abc");
    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => result.current.logout());

    expect(localStorage.getItem("refresh_token")).toBeNull();
    expect(logoutSession).toHaveBeenCalledWith("refresh-abc");
  });

  it("follows a renewal that happened elsewhere", () => {
    localStorage.setItem("access_token", makeToken("one"));
    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      localStorage.setItem("access_token", makeToken("two"));
      window.dispatchEvent(new Event("auth-changed"));
    });

    expect(result.current.userId).toBe("two");
  });

  it("logs out when the session expires", () => {
    localStorage.setItem("access_token", makeToken("abc123"));
    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      window.dispatchEvent(new Event("auth-expired"));
    });

    expect(result.current.isAuthenticated).toBe(false);
  });

  it("stops this device getting notifications when you log out", () => {
    const token = makeToken("abc123");
    localStorage.setItem("access_token", token);
    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => result.current.logout());

    expect(forgetThisDevice).toHaveBeenCalledWith(token);
  });
});