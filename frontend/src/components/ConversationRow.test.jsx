import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { renderWithProviders } from "../test/render";
import ConversationRow from "./ConversationRow";

const conversation = {
  id: "c1",
  role: "buyer",
  other_name: "Nimal",
  listing: {
    id: "l1",
    title: "Engineering Mathematics",
    price: 1500,
    image_url: null,
    status: "active",
  },
  last_message: {
    text: "Is this still available?",
    created_at: "2026-01-05T10:00:00+00:00",
    mine: true,
  },
  unread: false,
};

describe("ConversationRow", () => {
  it("shows the listing, the seller and your last message, and links to the chat", () => {
    renderWithProviders(<ConversationRow conversation={conversation} />);

    expect(screen.getByText("Engineering Mathematics")).toBeInTheDocument();
    expect(screen.getByText("Seller: Nimal")).toBeInTheDocument();
    expect(screen.getByText("You: Is this still available?")).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/messages/c1");
  });

  it("shows the buyer's last message to the seller", () => {
    renderWithProviders(
      <ConversationRow
        conversation={{
          ...conversation,
          role: "seller",
          last_message: { ...conversation.last_message, mine: false },
        }}
      />
    );

    expect(screen.getByText("Buyer: Nimal")).toBeInTheDocument();
    expect(screen.getByText("Is this still available?")).toBeInTheDocument();
  });

  it("shows a dot on unread conversations", () => {
    renderWithProviders(<ConversationRow conversation={{ ...conversation, unread: true }} />);

    expect(screen.getByLabelText("Unread messages")).toBeInTheDocument();
  });

  it("shows no dot once it's read", () => {
    renderWithProviders(<ConversationRow conversation={conversation} />);

    expect(screen.queryByLabelText("Unread messages")).not.toBeInTheDocument();
  });

  it("copes with a removed listing", () => {
    renderWithProviders(<ConversationRow conversation={{ ...conversation, listing: null }} />);

    expect(screen.getByText("Listing removed")).toBeInTheDocument();
  });
});