import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useIsAdmin } from "../hooks/useIsAdmin";
import { makeToken } from "../test/helpers";
import { renderWithProviders } from "../test/render";
import AccountMenu from "./AccountMenu";

vi.mock("../hooks/useIsAdmin", () => ({ useIsAdmin: vi.fn() }));

const originalMatchMedia = window.matchMedia;

function viewport(wide) {
  window.matchMedia = vi.fn().mockImplementation((query) => ({
    matches: wide,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

beforeEach(() => {
  useIsAdmin.mockReturnValue({ isAdmin: false, ready: true });
});

afterEach(() => {
  window.matchMedia = originalMatchMedia;
});

const logIn = () => localStorage.setItem("access_token", makeToken("user1"));
const trigger = () =>
  screen.getByRole("button", { name: /account menu|log in or register/i });

describe.each([
  ["wide screens", true],
  ["small screens", false],
])("on %s", (_label, wide) => {
  beforeEach(() => viewport(wide));

  it("keeps the menu hidden until you hover over the icon", async () => {
    logIn();
    const user = userEvent.setup();
    renderWithProviders(<AccountMenu />);

    expect(screen.queryByRole("link", { name: "Profile" })).not.toBeInTheDocument();

    await user.hover(trigger());

    expect(screen.getByRole("link", { name: "Profile" })).toBeInTheDocument();
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
  });

  it("opens with the keyboard and closes with Escape", async () => {
    logIn();
    const user = userEvent.setup();
    renderWithProviders(<AccountMenu />);

    await user.tab();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("link", { name: "Activity" })).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("link", { name: "Activity" })).not.toBeInTheDocument();
  });

  it("offers Log in and Register to visitors", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AccountMenu />);

    await user.hover(trigger());

    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "Register" })).toHaveAttribute(
      "href",
      "/register"
    );
  });

  it("offers Profile, Activity and Log out to members, and Admin only to admins", async () => {
    logIn();
    const user = userEvent.setup();
    const { unmount } = renderWithProviders(<AccountMenu />);
    await user.hover(trigger());

    expect(screen.getByRole("link", { name: "Profile" })).toHaveAttribute("href", "/profile");
    expect(screen.getByRole("link", { name: "Activity" })).toHaveAttribute(
      "href",
      "/my-activity"
    );
    expect(screen.getByRole("button", { name: "Log out" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Admin" })).not.toBeInTheDocument();

    unmount();
    useIsAdmin.mockReturnValue({ isAdmin: true, ready: true });
    renderWithProviders(<AccountMenu />);
    await user.hover(trigger());

    expect(screen.getByRole("link", { name: "Admin" })).toHaveAttribute("href", "/admin");
  });
});

describe("opening and closing", () => {
  beforeEach(() => viewport(true));

  it("stays open when a mouse click follows the hover", async () => {
    logIn();
    const user = userEvent.setup();
    renderWithProviders(<AccountMenu />);

    await user.hover(trigger());
    await user.click(trigger());

    expect(screen.getByRole("link", { name: "Profile" })).toBeInTheDocument();
  });

  it("opens on a tap and closes on a second tap", () => {
    logIn();
    renderWithProviders(<AccountMenu />);

    fireEvent.click(trigger());
    expect(screen.getByRole("link", { name: "Profile" })).toBeInTheDocument();

    fireEvent.click(trigger());
    expect(screen.queryByRole("link", { name: "Profile" })).not.toBeInTheDocument();
  });

  it("closes when you tap somewhere else", () => {
    logIn();
    renderWithProviders(<AccountMenu />);

    fireEvent.click(trigger());
    fireEvent.pointerDown(document.body);

    expect(screen.queryByRole("link", { name: "Profile" })).not.toBeInTheDocument();
  });

  it("logs you out and says so", async () => {
    logIn();
    const user = userEvent.setup();
    renderWithProviders(<AccountMenu />);

    await user.hover(trigger());
    await user.click(screen.getByRole("button", { name: "Log out" }));

    expect(localStorage.getItem("access_token")).toBeNull();
    expect(await screen.findByText("Logged out")).toBeInTheDocument();
  });
});