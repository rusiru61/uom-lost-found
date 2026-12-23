import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useMediaQuery } from "./useMediaQuery";

const originalMatchMedia = window.matchMedia;

afterEach(() => {
  window.matchMedia = originalMatchMedia;
});

/** A pretend screen whose size can change during a test. */
function fakeScreen(initial) {
  let matches = initial;
  const listeners = new Set();

  window.matchMedia = vi.fn().mockImplementation((query) => ({
    get matches() {
      return matches;
    },
    media: query,
    addEventListener: (_, listener) => listeners.add(listener),
    removeEventListener: (_, listener) => listeners.delete(listener),
  }));

  return {
    resize(next) {
      matches = next;
      listeners.forEach((listener) => listener());
    },
  };
}

describe("useMediaQuery", () => {
  it("reports whether the screen matches the query", () => {
    fakeScreen(true);
    const wide = renderHook(() => useMediaQuery("(min-width: 1024px)"));
    expect(wide.result.current).toBe(true);

    fakeScreen(false);
    const narrow = renderHook(() => useMediaQuery("(min-width: 1024px)"));
    expect(narrow.result.current).toBe(false);
  });

  it("updates when the window is resized", () => {
    const fake = fakeScreen(false);
    const { result } = renderHook(() => useMediaQuery("(min-width: 1024px)"));
    expect(result.current).toBe(false);

    act(() => fake.resize(true));

    expect(result.current).toBe(true);
  });
});