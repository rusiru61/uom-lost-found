import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useDocumentTitle } from "./useDocumentTitle";

describe("useDocumentTitle", () => {
  it("puts the page name before the site name", () => {
    renderHook(() => useDocumentTitle("Browse items"));

    expect(document.title).toBe("Browse items | UoM Lost & Found");
  });

  it("uses just the site name when there is no page name", () => {
    renderHook(() => useDocumentTitle());

    expect(document.title).toBe("UoM Lost & Found");
  });

  it("follows the page name when it changes", () => {
    const { rerender } = renderHook(({ title }) => useDocumentTitle(title), {
      initialProps: { title: "Loading" },
    });

    rerender({ title: "Black wallet" });

    expect(document.title).toBe("Black wallet | UoM Lost & Found");
  });
});