import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { getAlerts, getSavedSearches, markAlertsRead } from "../api/alerts";
import { renderWithProviders } from "../test/render";
import AlertsPanel from "./AlertsPanel";

vi.mock("../api/alerts", () => ({
  getAlerts: vi.fn(),
  markAlertsRead: vi.fn(),
  getSavedSearches: vi.fn(),
  deleteSavedSearch: vi.fn(),
}));

const alert = {
  id: "a1",
  search_label: '"wallet" · found',
  created_at: "2026-01-05T10:00:00+00:00",
  unread: true,
  item: {
    id: "i1",
    title: "Black wallet",
    status: "found",
    location: "Canteen",
    image_url: null,
  },
};

const onePage = (items) => ({ items, has_next: false, next_page: null });

describe("AlertsPanel", () => {
  it("shows new matches, what they matched, and a link to the item", async () => {
    getAlerts.mockResolvedValue(onePage([alert]));
    getSavedSearches.mockResolvedValue([]);
    renderWithProviders(<AlertsPanel unread={1} onRead={() => {}} />);

    expect(await screen.findByText("Black wallet")).toBeInTheDocument();
    expect(screen.getByText("New")).toBeInTheDocument();
    expect(screen.getByText(/Matched: "wallet"/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Black wallet/ })).toHaveAttribute(
      "href",
      "/items/i1"
    );
  });

  it("marks everything as read and reloads the list", async () => {
    getAlerts.mockResolvedValue(onePage([alert]));
    getSavedSearches.mockResolvedValue([]);
    markAlertsRead.mockResolvedValue({ updated: 1 });
    const onRead = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(<AlertsPanel unread={2} onRead={onRead} />);

    await user.click(await screen.findByRole("button", { name: "Mark all as read" }));

    expect(markAlertsRead).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(onRead).toHaveBeenCalled());
    await waitFor(() => expect(getAlerts).toHaveBeenCalledTimes(2));
  });

  it("explains how alerts start when there are none", async () => {
    getAlerts.mockResolvedValue(onePage([]));
    getSavedSearches.mockResolvedValue([]);
    renderWithProviders(<AlertsPanel unread={0} onRead={() => {}} />);

    expect(await screen.findByText("No matches yet")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Mark all as read" })).not.toBeInTheDocument();
  });
});