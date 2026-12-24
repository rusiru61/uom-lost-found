import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { deleteSavedSearch, getSavedSearches } from "../api/alerts";
import { renderWithProviders } from "../test/render";
import SavedSearches from "./SavedSearches";

vi.mock("../api/alerts", () => ({
  getSavedSearches: vi.fn(),
  deleteSavedSearch: vi.fn(),
}));

const search = { id: "s1", label: '"casio" · Calculator' };

describe("SavedSearches", () => {
  it("lists what you've saved", async () => {
    getSavedSearches.mockResolvedValue([search]);
    renderWithProviders(<SavedSearches />);

    expect(await screen.findByText('"casio" · Calculator')).toBeInTheDocument();
  });

  it("explains how to save one when there are none", async () => {
    getSavedSearches.mockResolvedValue([]);
    renderWithProviders(<SavedSearches />);

    expect(await screen.findByText(/No saved searches yet/)).toBeInTheDocument();
  });

  it("removes a search", async () => {
    getSavedSearches.mockResolvedValue([search]);
    deleteSavedSearch.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithProviders(<SavedSearches />);

    await user.click(await screen.findByRole("button", { name: /Remove saved search/ }));

    expect(deleteSavedSearch).toHaveBeenCalledWith("s1");
    expect(await screen.findByText("Search removed")).toBeInTheDocument();
    expect(screen.queryByText('"casio" · Calculator')).not.toBeInTheDocument();
  });
});