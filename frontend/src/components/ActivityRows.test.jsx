import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { renderWithProviders } from "../test/render";
import { MyItemRow, MyListingRow } from "./ActivityRows";

const item = { id: "i1", title: "Wallet", status: "found", location: "Library" };
const listing = { id: "l1", title: "Lamp", price: 500, condition: "good", status: "active" };

describe("hidden posts in My activity", () => {
  it("marks a hidden item", () => {
    renderWithProviders(<MyItemRow item={{ ...item, hidden: true }} />);

    expect(screen.getByText("Hidden")).toBeInTheDocument();
  });

  it("marks a hidden listing", () => {
    renderWithProviders(<MyListingRow listing={{ ...listing, hidden: true }} />);

    expect(screen.getByText("Hidden")).toBeInTheDocument();
  });

  it("adds no mark to a normal item", () => {
    renderWithProviders(<MyItemRow item={item} />);

    expect(screen.queryByText("Hidden")).not.toBeInTheDocument();
  });
});