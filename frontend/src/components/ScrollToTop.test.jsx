import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Link, MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import ScrollToTop from "./ScrollToTop";

let scrollTo;

beforeEach(() => {
  scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});

afterEach(() => {
  scrollTo.mockRestore();
});

function setup() {
  return render(
    <MemoryRouter initialEntries={["/a"]}>
      <ScrollToTop />
      <Link to="/b">to b</Link>
      <Link to="/a?filter=1">same page</Link>
    </MemoryRouter>
  );
}

describe("ScrollToTop", () => {
  it("goes to the top when the page changes", async () => {
    const user = userEvent.setup();
    setup();
    const before = scrollTo.mock.calls.length;

    await user.click(screen.getByRole("link", { name: "to b" }));

    expect(scrollTo.mock.calls.length).toBeGreaterThan(before);
    expect(scrollTo).toHaveBeenLastCalledWith(0, 0);
  });

  it("stays put when only the query string changes", async () => {
    const user = userEvent.setup();
    setup();
    const before = scrollTo.mock.calls.length;

    await user.click(screen.getByRole("link", { name: "same page" }));

    expect(scrollTo.mock.calls.length).toBe(before);
  });

  it("switches off the browser's own scroll memory", () => {
    Object.defineProperty(window.history, "scrollRestoration", {
      value: "auto",
      writable: true,
      configurable: true,
    });

    setup();

    expect(window.history.scrollRestoration).toBe("manual");
  });
});