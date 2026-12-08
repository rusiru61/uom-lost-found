import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { makeToken } from "../test/helpers";
import { renderWithProviders } from "../test/render";
import ItemCard from "./ItemCard";

const item = {
  id: "i1",
  title: "Black wallet",
  description: "Found near the canteen",
  location: "Canteen",
  status: "found",
  image_url: null,
  created_by: "owner1",
};

describe("ItemCard", () => {
  it("shows the item's details and links to its page", () => {
    renderWithProviders(<ItemCard item={item} />);

    expect(screen.getByText("Black wallet")).toBeInTheDocument();
    expect(screen.getByText("Found near the canteen")).toBeInTheDocument();
    expect(screen.getByText("Canteen")).toBeInTheDocument();
    expect(screen.getByText("found")).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/items/i1");
  });

  it("shows the photo with the title as its description", () => {
    renderWithProviders(
      <ItemCard item={{ ...item, image_url: "https://example.com/wallet.jpg" }} />
    );

    expect(screen.getByRole("img", { name: "Black wallet" })).toHaveAttribute(
      "src",
      "https://example.com/wallet.jpg"
    );
  });

  it("shows a placeholder instead of a broken image when there is no photo", () => {
    renderWithProviders(<ItemCard item={item} />);

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("marks the card as yours when you posted it", () => {
    localStorage.setItem("access_token", makeToken("owner1"));
    renderWithProviders(<ItemCard item={item} />);

    expect(screen.getByText("Yours")).toBeInTheDocument();
  });

  it("doesn't mark other people's items as yours", () => {
    localStorage.setItem("access_token", makeToken("someone-else"));
    renderWithProviders(<ItemCard item={item} />);

    expect(screen.queryByText("Yours")).not.toBeInTheDocument();
  });
});