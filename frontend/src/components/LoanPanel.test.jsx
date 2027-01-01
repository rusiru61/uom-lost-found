import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getLoans, requestLoan, updateLoan } from "../api/loans";
import { makeToken } from "../test/helpers";
import { renderWithProviders } from "../test/render";
import LoanPanel from "./LoanPanel";

vi.mock("../api/loans", () => ({
  getLoans: vi.fn(),
  requestLoan: vi.fn(),
  updateLoan: vi.fn(),
}));

const loan = {
  id: "n1",
  borrower_name: "Kasun",
  status: "requested",
  due_on: "2026-03-05",
  message: "For the exam",
};

function renderPanel(props) {
  renderWithProviders(<LoanPanel listing={{ id: "l1" }} {...props} />);
}

describe("LoanPanel", () => {
  beforeEach(() => {
    localStorage.setItem("access_token", makeToken("me"));
    getLoans.mockResolvedValue([]);
  });

  it("sends a request with a return date", async () => {
    requestLoan.mockResolvedValue({});
    const user = userEvent.setup();
    renderPanel();

    await user.click(screen.getByRole("button", { name: "Ask to borrow" }));

    expect(requestLoan).toHaveBeenCalledWith("l1", {
      due_on: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      message: "",
    });
  });

  it("lets a waiting borrower cancel instead of asking again", async () => {
    getLoans.mockResolvedValue([loan]);
    updateLoan.mockResolvedValue({});
    const user = userEvent.setup();
    renderPanel();

    await user.click(await screen.findByRole("button", { name: "Cancel request" }));

    expect(updateLoan).toHaveBeenCalledWith("n1", "cancel");
  });

  it("offers no form while it is lent out", async () => {
    renderPanel({ listing: { id: "l1", lent_out: true } });

    expect(screen.getByText("It's lent out right now.")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Ask to borrow" })
    ).not.toBeInTheDocument();
  });

  it("lets the owner approve a request", async () => {
    getLoans.mockResolvedValue([loan]);
    updateLoan.mockResolvedValue({});
    const user = userEvent.setup();
    renderPanel({ isOwner: true });

    await user.click(await screen.findByRole("button", { name: "Approve" }));

    expect(updateLoan).toHaveBeenCalledWith("n1", "approve");
  });

  it("lets the owner mark an approved loan as handed over", async () => {
    getLoans.mockResolvedValue([{ ...loan, status: "approved" }]);
    updateLoan.mockResolvedValue({});
    const user = userEvent.setup();
    renderPanel({ isOwner: true });

    await user.click(
      await screen.findByRole("button", { name: "Mark as handed over" })
    );

    expect(updateLoan).toHaveBeenCalledWith("n1", "handover");
  });

  it("lets the borrower say it is back", async () => {
    getLoans.mockResolvedValue([{ ...loan, status: "handed_over" }]);
    updateLoan.mockResolvedValue({});
    const user = userEvent.setup();
    renderPanel();

    await user.click(
      await screen.findByRole("button", { name: "I've returned it" })
    );

    expect(updateLoan).toHaveBeenCalledWith("n1", "returned");
  });

  it("lets the owner confirm the return", async () => {
    getLoans.mockResolvedValue([
      { ...loan, status: "handed_over", return_reported: true },
    ]);
    updateLoan.mockResolvedValue({});
    const user = userEvent.setup();
    renderPanel({ isOwner: true });

    await user.click(
      await screen.findByRole("button", { name: "Confirm return" })
    );

    expect(updateLoan).toHaveBeenCalledWith("n1", "confirm-return");
  });
});