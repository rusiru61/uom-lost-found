import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { banUser, unbanUser, deleteUser } from "../api/admin";
import { renderWithProviders } from "../test/render";
import UserRow from "./UserRow";

vi.mock("../api/admin", () => ({ banUser: vi.fn(), unbanUser: vi.fn(), deleteUser: vi.fn() }));

const person = { id: "u1", name: "Sam", email: "sam@example.com", banned: false };

function renderRow(user, onChanged = () => {}) {
  renderWithProviders(<UserRow user={user} onChanged={onChanged} />);
}

describe("UserRow", () => {
  it("bans only after a reason is given", async () => {
    banUser.mockResolvedValue({});
    const onChanged = vi.fn();
    const user = userEvent.setup();
    renderRow(person, onChanged);

    await user.click(screen.getByRole("button", { name: "Ban" }));
    const confirm = screen.getByRole("button", { name: "Confirm ban" });
    expect(confirm).toBeDisabled();

    await user.type(screen.getByLabelText("Reason for the ban"), "Spam");
    await user.click(confirm);

    expect(banUser).toHaveBeenCalledWith("u1", "Spam");
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
  });

  it("shows the reason and can unban", async () => {
    unbanUser.mockResolvedValue({});
    const user = userEvent.setup();
    renderRow({ ...person, banned: true, ban_reason: "Spam" });

    expect(screen.getByText("Reason: Spam")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Unban" }));

    expect(unbanUser).toHaveBeenCalledWith("u1");
  });

  it("offers no ban button for an admin", () => {
    renderRow({ ...person, is_admin: true });

    expect(screen.queryByRole("button", { name: "Ban" })).not.toBeInTheDocument();
  });

  it("deletes a banned account only after confirming", async () => {
    deleteUser.mockResolvedValue({});
    const user = userEvent.setup();
    renderRow({ ...person, banned: true });

    await user.click(screen.getByRole("button", { name: "Delete account" }));
    expect(deleteUser).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Yes, delete for good" }));

    expect(deleteUser).toHaveBeenCalledWith("u1");
  });
});