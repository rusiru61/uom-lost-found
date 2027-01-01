import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { getMyLoans } from "../api/loans";
import { renderWithProviders } from "../test/render";
import MyLoans from "./MyLoans";

vi.mock("../api/loans", () => ({ getMyLoans: vi.fn() }));

describe("MyLoans", () => {
  it("shows which side you are on and what is overdue", async () => {
    getMyLoans.mockResolvedValue([
      {
        id: "n1",
        listing_id: "l1",
        listing_title: "Scientific calculator",
        role: "borrower",
        status: "handed_over",
        due_on: "2020-01-05",
      },
    ]);
    renderWithProviders(<MyLoans />);

    expect(await screen.findByText("Scientific calculator")).toBeInTheDocument();
    expect(screen.getByText(/Borrowing/)).toBeInTheDocument();
    expect(screen.getByText("Overdue")).toBeInTheDocument();
  });
});