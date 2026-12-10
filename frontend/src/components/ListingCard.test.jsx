import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { makeToken } from "../test/helpers";
import { renderWithProviders } from "../test/render";
import ListingCard from "./ListingCard";

const listing = {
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
};

describe("ListingCard", () => {
  it("shows the price, condition and location and links to the listing", () => {
    renderWithProviders(<ListingCard listing={listing} />);

    expect(screen.getByText("Rs 1,500")).toBeInTheDocument();
    expect(screen.getByText("Engineering Mathematics")).toBeInTheDocument();
    expect(screen.getByText("Good")).toBeInTheDocument();
    expect(screen.getByText("Hostel")).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/marketplace/l1");
  });

  it("says Free for a price of zero", () => {
    renderWithProviders(<ListingCard listing={{ ...listing, price: 0 }} />);

    expect(screen.getByText("Free")).toBeInTheDocument();
  });

  it("marks sold listings", () => {
    renderWithProviders(<ListingCard listing={{ ...listing, status: "sold" }} />);

    expect(screen.getByText("Sold")).toBeInTheDocument();
  });

  it("marks your own listings", () => {
    localStorage.setItem("access_token", makeToken("seller1"));
    renderWithProviders(<ListingCard listing={listing} />);

    expect(screen.getByText("Yours")).toBeInTheDocument();
  });
});