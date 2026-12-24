import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { getItems } from "../api/items";
import { renderWithProviders } from "../test/render";
import Home from "./Home";
import { saveSearch } from "../api/alerts";
import { makeToken } from "../test/helpers";

vi.mock("../api/items", () => ({ getItems: vi.fn() }));
vi.mock("../api/alerts", () => ({ saveSearch: vi.fn() }));

const wallet = {
  id: "i1",
  title: "Black wallet",
  description: "Found near the canteen",
  category: "Other",
  location: "Canteen",
  status: "found",
  image_url: null,
  created_by: "owner1",
};

function page(items) {
  return {
    items,
    page: 1,
    page_size: 9,
    total: items.length,
    total_pages: 1,
    has_next: false,
    has_previous: false,
    next_page: null,
    previous_page: null,
  };
}

describe("Browse page", () => {
  it("shows the items once they load", async () => {
    getItems.mockResolvedValue(page([wallet]));
    renderWithProviders(<Home />);

    expect(await screen.findByText("Black wallet")).toBeInTheDocument();
  });

  it("explains when there are no items", async () => {
    getItems.mockResolvedValue(page([]));
    renderWithProviders(<Home />);

    expect(await screen.findByText("No items found")).toBeInTheDocument();
  });

  it("shows an error and recovers when you try again", async () => {
    getItems
      .mockRejectedValueOnce(new Error("server down"))
      .mockResolvedValueOnce(page([wallet]));
    const user = userEvent.setup();
    renderWithProviders(<Home />);

    await user.click(await screen.findByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Black wallet")).toBeInTheDocument();
  });

  it("searches for the text you typed", async () => {
    getItems.mockResolvedValue(page([]));
    const user = userEvent.setup();
    renderWithProviders(<Home />);
    await screen.findByText("No items found");

    await user.type(screen.getByLabelText("Search items"), "casio");
    await user.click(screen.getByRole("button", { name: "Search" }));

    await waitFor(() =>
      expect(getItems).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: "casio", page: 1 })
      )
    );
  });

  it("filters by location as soon as you pick one", async () => {
    getItems.mockResolvedValue(page([]));
    const user = userEvent.setup();
    renderWithProviders(<Home />);
    await screen.findByText("No items found");

    await user.selectOptions(screen.getByLabelText("Location"), "EOE");

    await waitFor(() =>
      expect(getItems).toHaveBeenLastCalledWith(
        expect.objectContaining({ location: "EOE" })
      )
    );
  });

  it("filters by category as soon as you pick one", async () => {
    getItems.mockResolvedValue(page([]));
    const user = userEvent.setup();
    renderWithProviders(<Home />);
    await screen.findByText("No items found");

    await user.selectOptions(screen.getByLabelText("Category"), "Calculator");

    await waitFor(() =>
      expect(getItems).toHaveBeenLastCalledWith(
        expect.objectContaining({ category: "Calculator" })
      )
    );
  });

  it("filters by how recently something was lost or found", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 0, 15, 12, 0));

    try {
      getItems.mockResolvedValue(page([]));
      const user = userEvent.setup();
      renderWithProviders(<Home />);
      await screen.findByText("No items found");

      await user.selectOptions(screen.getByLabelText("When"), "7");

      await waitFor(() =>
        expect(getItems).toHaveBeenLastCalledWith(
          expect.objectContaining({ date_from: "2026-01-08" })
        )
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it("offers a Post an item button next to the title", () => {
    getItems.mockResolvedValue(page([]));
    renderWithProviders(<Home />);

    expect(screen.getAllByRole("link", { name: "Post an item" })[0]).toHaveAttribute(
      "href",
      "/create-item"
    );
  });

  it("doesn't offer to save searches to visitors who aren't logged in", async () => {
    getItems.mockResolvedValue(page([]));
    const user = userEvent.setup();
    renderWithProviders(<Home />);
    await screen.findByText("No items found");

    await user.selectOptions(screen.getByLabelText("Category"), "Calculator");

    expect(screen.queryByRole("button", { name: "Save this search" })).not.toBeInTheDocument();
  });

  it("offers to save a search once there is something to save", async () => {
    localStorage.setItem("access_token", makeToken("u1"));
    getItems.mockResolvedValue(page([]));
    const user = userEvent.setup();
    renderWithProviders(<Home />);
    await screen.findByText("No items found");
    expect(screen.queryByRole("button", { name: "Save this search" })).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Category"), "Calculator");

    expect(await screen.findByRole("button", { name: "Save this search" })).toBeInTheDocument();
  });

  it("saves exactly the search and filters you applied", async () => {
    localStorage.setItem("access_token", makeToken("u1"));
    getItems.mockResolvedValue(page([]));
    saveSearch.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithProviders(<Home />);
    await screen.findByText("No items found");

    await user.type(screen.getByLabelText("Search items"), "  Casio ");
    await user.selectOptions(screen.getByLabelText("Category"), "Calculator");
    await user.selectOptions(screen.getByLabelText("Location"), "E1");
    await user.click(await screen.findByRole("button", { name: "Save this search" }));

    expect(saveSearch).toHaveBeenCalledWith({
      query: "Casio",
      category: "Calculator",
      location: "E1",
      status: null,
    });
    expect(await screen.findByText(/Search saved/)).toBeInTheDocument();
  });

  it("tells you why a search couldn't be saved", async () => {
    localStorage.setItem("access_token", makeToken("u1"));
    getItems.mockResolvedValue(page([]));
    saveSearch.mockRejectedValue({
      response: { data: { detail: "You can save up to 10 searches. Delete one first." } },
    });
    const user = userEvent.setup();
    renderWithProviders(<Home />);
    await screen.findByText("No items found");

    await user.selectOptions(screen.getByLabelText("Category"), "Calculator");
    await user.click(await screen.findByRole("button", { name: "Save this search" }));

    expect(await screen.findByText(/up to 10 searches/)).toBeInTheDocument();
  });
});