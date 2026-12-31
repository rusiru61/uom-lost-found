import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getActions, getReports, getUsers } from "../api/admin";
import { renderWithProviders } from "../test/render";
import Admin from "./Admin";

vi.mock("../api/admin", () => ({
  getActions: vi.fn(),
  getReports: vi.fn(),
  getUsers: vi.fn(),
}));
vi.mock("../hooks/useIsAdmin", () => ({
  useIsAdmin: () => ({ isAdmin: true, ready: true }),
}));

const page = (items) => ({ items, has_next: false, next_page: null });

describe("Admin", () => {
  beforeEach(() => {
    getReports.mockResolvedValue(page([]));
    getUsers.mockResolvedValue(page([]));
  });

  it("searches users by what was typed", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Admin />);

    await user.click(screen.getByRole("button", { name: "Users" }));
    await user.type(screen.getByLabelText("Search by name or email"), "sam");
    await user.click(screen.getByRole("button", { name: "Search" }));

    await waitFor(() =>
      expect(getUsers).toHaveBeenLastCalledWith(
        1,
        JSON.stringify({ q: "sam", bannedOnly: false })
      )
    );
  });

  it("lists what admins have done", async () => {
    getActions.mockResolvedValue(
      page([
        {
          id: "a1",
          action: "ban_user",
          label: "Sam",
          reason: "Spam",
          admin_name: "Ada",
          created_at: "2026-01-05T10:00:00+00:00",
        },
      ])
    );
    const user = userEvent.setup();
    renderWithProviders(<Admin />);

    await user.click(screen.getByRole("button", { name: "Log" }));

    expect(await screen.findByText("Banned a user: Sam")).toBeInTheDocument();
  });
});