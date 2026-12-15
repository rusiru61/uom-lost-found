import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { getConversations } from "../api/conversations";
import { renderWithProviders } from "../test/render";
import Messages from "./Messages";

vi.mock("../api/conversations", () => ({ getConversations: vi.fn() }));

const conversation = {
  id: "c1",
  role: "buyer",
  other_name: "Nimal",
  listing: { id: "l1", title: "Engineering Mathematics", price: 1500, image_url: null, status: "active" },
  last_message: { text: "Is it free tomorrow?", created_at: "2026-01-05T10:00:00+00:00", mine: false },
  unread: true,
};

describe("Messages page", () => {
  it("lists your conversations", async () => {
    getConversations.mockResolvedValue({ items: [conversation], has_next: false, next_page: null });
    renderWithProviders(<Messages />);

    expect(await screen.findByText("Engineering Mathematics")).toBeInTheDocument();
    expect(screen.getByText("Is it free tomorrow?")).toBeInTheDocument();
  });

  it("explains when there are no conversations", async () => {
    getConversations.mockResolvedValue({ items: [], has_next: false, next_page: null });
    renderWithProviders(<Messages />);

    expect(await screen.findByText("No messages yet")).toBeInTheDocument();
  });
});