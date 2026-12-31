import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { getHandover } from "../api/claims";
import { renderWithProviders } from "../test/render";
import HandoverCard from "./HandoverCard";

vi.mock("../api/claims", () => ({ getHandover: vi.fn() }));

const asClaimant = {
  your_role: "claimant",
  contact: { name: "Nimal Perera", phone: "0771234567" },
};

describe("HandoverCard", () => {
  it("shows who to contact, how they're connected to the item, and their number", async () => {
    getHandover.mockResolvedValue(asClaimant);
    renderWithProviders(<HandoverCard itemId="i1" />);

    expect(await screen.findByText("Arrange the handover")).toBeInTheDocument();
    expect(screen.getByText("Nimal Perera")).toBeInTheDocument();
    expect(screen.getByText("NP")).toBeInTheDocument();
    expect(screen.getByText("Posted this item")).toBeInTheDocument();
    expect(screen.getByText("0771234567")).toBeInTheDocument();
  });

  it("opens WhatsApp and calls with the number in the right format", async () => {
    getHandover.mockResolvedValue(asClaimant);
    renderWithProviders(<HandoverCard itemId="i1" />);

    const whatsapp = await screen.findByRole("link", { name: "WhatsApp" });
    expect(whatsapp).toHaveAttribute("href", "https://wa.me/94771234567");
    expect(whatsapp).toHaveAttribute("target", "_blank");
    expect(screen.getByRole("link", { name: "Call" })).toHaveAttribute(
      "href",
      "tel:0771234567"
    );
  });

  it("words it differently for the person who approved the claim", async () => {
    getHandover.mockResolvedValue({
      your_role: "owner",
      contact: { name: "Kasun Silva", phone: "0711234567" },
    });
    renderWithProviders(<HandoverCard itemId="i1" />);

    expect(await screen.findByText(/You approved this claim/)).toBeInTheDocument();
    expect(screen.getByText("Claimed this item")).toBeInTheDocument();
  });

  it("copies the number", async () => {
    getHandover.mockResolvedValue(asClaimant);
    const user = userEvent.setup();
    renderWithProviders(<HandoverCard itemId="i1" />);

    await user.click(await screen.findByRole("button", { name: "Copy number" }));

    expect(await screen.findByText("Number copied")).toBeInTheDocument();
    await expect(navigator.clipboard.readText()).resolves.toBe("0771234567");
  });

  it("points to the chat when the other person hasn't added a number", async () => {
    getHandover.mockResolvedValue({
      your_role: "claimant",
      contact: { name: "Nimal Perera", phone: null },
    });
    renderWithProviders(<HandoverCard itemId="i1" />);

    expect(await screen.findByText(/hasn't added a contact number/)).toBeInTheDocument();
    expect(screen.getByText(/Use the chat to agree on a time and place/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "WhatsApp" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Copy number" })).not.toBeInTheDocument();
  });

  it("shows nothing to people who aren't part of the handover", async () => {
    getHandover.mockRejectedValue({ response: { status: 403 } });
    renderWithProviders(<HandoverCard itemId="i1" />);

    await waitFor(() => expect(getHandover).toHaveBeenCalled());

    expect(screen.queryByText("Arrange the handover")).not.toBeInTheDocument();
  });
});