import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useIsAdmin } from "../hooks/useIsAdmin";
import { useUnreadMessages } from "../hooks/useUnreadMessages";
import { makeToken } from "../test/helpers";
import { renderWithProviders } from "../test/render";
import Navbar from "./Navbar";

vi.mock("../hooks/useIsAdmin", () => ({ useIsAdmin: vi.fn() }));
vi.mock("../hooks/useUnreadMessages", () => ({ useUnreadMessages: vi.fn() }));

function setup({ loggedIn = false, admin = false, unread = 0 } = {}) {
  if (loggedIn) localStorage.setItem("access_token", makeToken("user1"));
  useIsAdmin.mockReturnValue({ isAdmin: admin, ready: true });
  useUnreadMessages.mockReturnValue(unread);

  return renderWithProviders(<Navbar />);
}

describe("Navbar", () => {
  it("offers Log in and Register to visitors", () => {
    setup();

    expect(screen.getAllByRole("link", { name: "Log in" })[0]).toHaveAttribute(
      "href",
      "/login"
    );
    expect(screen.getByRole("link", { name: "Register" })).toHaveAttribute(
      "href",
      "/register"
    );
    expect(screen.queryByRole("link", { name: "Your profile" })).not.toBeInTheDocument();
  });

  it("shows a profile icon instead of the login buttons once you're logged in", () => {
    setup({ loggedIn: true });

    expect(screen.getByRole("link", { name: "Your profile" })).toHaveAttribute(
      "href",
      "/profile"
    );
    expect(screen.queryByRole("link", { name: "Register" })).not.toBeInTheDocument();
    expect(screen.queryAllByRole("link", { name: "Log in" })).toHaveLength(0);
  });

  it("shows Post and Activity to members only", () => {
    const { unmount } = setup();
    expect(screen.queryAllByRole("link", { name: "Post" })).toHaveLength(0);
    expect(screen.queryAllByRole("link", { name: "Activity" })).toHaveLength(0);
    unmount();

    setup({ loggedIn: true });
    expect(screen.getAllByRole("link", { name: "Post" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "Activity" }).length).toBeGreaterThan(0);
  });

  it("shows Admin only to admins", () => {
    const { unmount } = setup({ loggedIn: true });
    expect(screen.queryByRole("link", { name: "Admin" })).not.toBeInTheDocument();
    unmount();

    setup({ loggedIn: true, admin: true });
    expect(screen.getByRole("link", { name: "Admin" })).toHaveAttribute("href", "/admin");
  });

  it("tells you about unread messages", () => {
    setup({ loggedIn: true, unread: 3 });

    expect(screen.getByRole("link", { name: "Messages (3 unread)" })).toHaveAttribute(
      "href",
      "/messages"
    );
  });

  it("keeps Profile as a phone tab, with the round icon covering it on wider screens", () => {
    setup({ loggedIn: true });

    expect(screen.getAllByRole("link", { name: "Profile" })).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Your profile" })).toBeInTheDocument();
  });
});