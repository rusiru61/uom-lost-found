import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { deleteAccount } from "../api/profile";
import { renderWithProviders } from "../test/render";
import DeleteAccount from "./DeleteAccount";

vi.mock("../api/profile", () => ({ deleteAccount: vi.fn() }));

describe("DeleteAccount", () => {
  it("asks for the password before deleting", async () => {
    deleteAccount.mockRejectedValue({ response: { status: 403, data: {} } });
    const user = userEvent.setup();
    renderWithProviders(<DeleteAccount />);

    await user.click(screen.getByRole("button", { name: "Delete my account" }));
    const confirm = screen.getByRole("button", { name: "Delete permanently" });
    expect(confirm).toBeDisabled();

    await user.type(screen.getByLabelText("Your password"), "Password123");
    await user.click(confirm);

    expect(deleteAccount).toHaveBeenCalledWith("Password123");
  });
});