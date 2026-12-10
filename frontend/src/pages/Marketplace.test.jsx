import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { getListings } from "../api/listings";
import { renderWithProviders } from "../test/render";
import Marketplace from "./Marketplace";

vi.mock("../api/listings", () => ({ getListings: vi.fn() }));

const book = {
  id: "l1",
  title: "Engineering Mathematics",
  description: "Lightly used",
  category: "Books",
  condition: "good",
  price: 1500,
  location: "Hostel",
  status: "active",
  image_url: null,
  seller_id: "seller1",
  seller_name: "Nimal",
  created_at: "2026-01-05T10:00:00+00:00",
};

function page(items) {
  return {
    items,
    page: 1,
    page_size: 12,
    total: items.length,
    total_pages: 1,
    has_next: false,
    has_previous: false,
    next_page: null,
    previous_page: null,
  };
}

describe("Marketplace page", () => {
  it("shows the listings once they load", async () => {
    getListings.mockResolvedValue(page([book]));
    renderWithProviders(<Marketplace />);

    expect(await screen.findByText("Engineering Mathematics")).toBeInTheDocument();
    expect(screen.getByText("Rs 1,500")).toBeInTheDocument();
  });

  it("explains when nothing is for sale", async () => {
    getListings.mockResolvedValue(page([]));
    renderWithProviders(<Marketplace />);

    expect(await screen.findByText("No listings found")).toBeInTheDocument();
  });

  it("filters by category as soon as you pick one", async () => {
    getListings.mockResolvedValue(page([]));
    const user = userEvent.setup();
    renderWithProviders(<Marketplace />);
    await screen.findByText("No listings found");

    await user.selectOptions(screen.getByLabelText("Category"), "Books");

    await waitFor(() =>
      expect(getListings).toHaveBeenLastCalledWith(
        expect.objectContaining({ category: "Books" })
      )
    );
  });
});