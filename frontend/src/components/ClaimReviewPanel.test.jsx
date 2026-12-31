import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { getClaims } from "../api/claims";
import { renderWithProviders } from "../test/render";
import ClaimReviewPanel from "./ClaimReviewPanel";

vi.mock("../api/claims", () => ({
  getClaims: vi.fn(),
  approveClaim: vi.fn(),
  rejectClaim: vi.fn(),
}));

const claim = {
  id: "c1",
  status: "pending",
  proof: "My name is inside",
  created_at: "2026-01-05T10:00:00+00:00",
};

describe("ClaimReviewPanel", () => {
  it("shows pending claims ready to decide", async () => {
    getClaims.mockResolvedValue({ items: [claim] });
    renderWithProviders(<ClaimReviewPanel itemId="i1" />);

    expect(await screen.findByText("My name is inside")).toBeVisible();
    expect(screen.getByRole("button", { name: "Approve" })).toBeInTheDocument();
  });

  it("folds the claim away once approved", async () => {
    getClaims.mockResolvedValue({ items: [{ ...claim, status: "approved" }] });
    renderWithProviders(<ClaimReviewPanel itemId="i1" />);

    expect(await screen.findByText("Approved claim")).toBeVisible();
    expect(screen.getByText("My name is inside")).not.toBeVisible();
  });
});