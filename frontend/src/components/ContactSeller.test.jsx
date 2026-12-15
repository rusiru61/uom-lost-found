import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { getConversationFor, startConversation } from "../api/conversations";
import { makeToken } from "../test/helpers";
import { renderWithProviders } from "../test/render";
import ContactSeller from "./ContactSeller";

vi.mock("../api/conversations", () => ({
  getConversationFor: vi.fn(),
  startConversation: vi.fn(),
}));

const listing = { id: "l1", seller_name: "Nimal", status: "active" };

function logIn() {
  localStorage.setItem("access_token", makeToken("buyer1"));
}

describe("ContactSeller", () => {
  it("asks guests to log in", () => {
    renderWithProviders(<ContactSeller listing={listing} />);

    expect(
      screen.getByRole("link", { name: "Log in to message the seller" })
    ).toHaveAttribute("href", "/login");
  });

  it("links back to an existing conversation", async () => {
    logIn();
    getConversationFor.mockResolvedValue({ conversation_id: "c1" });
    renderWithProviders(<ContactSeller listing={listing} />);

    expect(
      await screen.findByRole("link", { name: "Continue conversation" })
    ).toHaveAttribute("href", "/messages/c1");
  });

  it("says so when the listing is sold and there is no conversation", async () => {
    logIn();
    getConversationFor.mockResolvedValue({ conversation_id: null });
    renderWithProviders(<ContactSeller listing={{ ...listing, status: "sold" }} />);

    expect(await screen.findByText("This listing has been sold.")).toBeInTheDocument();
  });

  it("starts a conversation with a friendly opener", async () => {
    logIn();
    getConversationFor.mockResolvedValue({ conversation_id: null });
    startConversation.mockResolvedValue({ conversation_id: "c9", message: {} });
    const user = userEvent.setup();
    renderWithProviders(<ContactSeller listing={listing} />);

    expect(await screen.findByLabelText("Message to Nimal")).toHaveValue(
      "Hi, is this still available?"
    );
    await user.click(screen.getByRole("button", { name: "Send message" }));

    expect(startConversation).toHaveBeenCalledWith("l1", "Hi, is this still available?");
  });

  it("shows the server's reason when sending fails", async () => {
    logIn();
    getConversationFor.mockResolvedValue({ conversation_id: null });
    startConversation.mockRejectedValue({
      response: { data: { detail: "This listing has been sold." } },
    });
    const user = userEvent.setup();
    renderWithProviders(<ContactSeller listing={listing} />);

    await user.click(await screen.findByRole("button", { name: "Send message" }));

    expect(await screen.findByText("This listing has been sold.")).toBeInTheDocument();
  });
});