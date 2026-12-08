import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { createClaim } from "../api/claims";
import { makeToken } from "../test/helpers";
import { renderWithProviders } from "../test/render";
import ClaimForm from "./ClaimForm";

vi.mock("../api/claims", () => ({ createClaim: vi.fn() }));

const QUESTION = "What sticker is on the back?";

function logIn() {
  localStorage.setItem("access_token", makeToken("claimant1"));
}

describe("ClaimForm", () => {
  it("asks guests to log in instead of showing the form", () => {
    renderWithProviders(<ClaimForm itemId="i1" />);

    expect(screen.getByRole("link", { name: "Log in to claim" })).toHaveAttribute(
      "href",
      "/login"
    );
    expect(screen.queryByLabelText("Proof of ownership")).not.toBeInTheDocument();
  });

  it("says claims are closed on resolved items", () => {
    renderWithProviders(<ClaimForm itemId="i1" resolved />);

    expect(
      screen.getByRole("heading", { name: "Claims are closed" })
    ).toBeInTheDocument();
  });

  it("makes the claimant answer the verification question", async () => {
    logIn();
    createClaim.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithProviders(<ClaimForm itemId="i1" question={QUESTION} />);

    const send = screen.getByRole("button", { name: "Send claim" });
    expect(send).toBeDisabled();

    await user.type(screen.getByLabelText("Proof of ownership"), "It has a scratch");
    expect(send).toBeDisabled(); // still needs the answer

    await user.type(screen.getByLabelText(QUESTION), "A red dragon");
    expect(send).toBeEnabled();

    await user.click(send);

    expect(createClaim).toHaveBeenCalledWith("i1", {
      proof: "It has a scratch",
      answer: "A red dragon",
    });
    expect(
      await screen.findByRole("heading", { name: "Claim sent" })
    ).toBeInTheDocument();
  });

  it("sends no answer when the item has no question", async () => {
    logIn();
    createClaim.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithProviders(<ClaimForm itemId="i1" />);

    await user.type(screen.getByLabelText("Proof of ownership"), "It is mine");
    await user.click(screen.getByRole("button", { name: "Send claim" }));

    expect(createClaim).toHaveBeenCalledWith("i1", { proof: "It is mine" });
  });

  it("shows the server's reason and keeps the form when sending fails", async () => {
    logIn();
    createClaim.mockRejectedValue({
      response: { data: { detail: "Cannot claim your own item" } },
    });
    const user = userEvent.setup();
    renderWithProviders(<ClaimForm itemId="i1" />);

    await user.type(screen.getByLabelText("Proof of ownership"), "It is mine");
    await user.click(screen.getByRole("button", { name: "Send claim" }));

    expect(await screen.findByText("Cannot claim your own item")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send claim" })).toBeInTheDocument();
  });
});