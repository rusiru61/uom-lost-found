import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getComments } from "../api/comments";
import { renderWithProviders } from "../test/render";
import CommentSection from "./CommentSection";

vi.mock("../api/comments", () => ({ getComments: vi.fn(), createComment: vi.fn() }));

describe("CommentSection", () => {
  beforeEach(() => {
    getComments.mockResolvedValue({ items: [], has_next: false });
  });

  it("offers no way to comment when closed", async () => {
    renderWithProviders(<CommentSection itemId="i1" closed />);

    expect(await screen.findByText("No comments were posted.")).toBeInTheDocument();
    expect(screen.getByText(/Comments are closed/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Log in" })).not.toBeInTheDocument();
  });

  it("invites visitors to log in when open", async () => {
    renderWithProviders(<CommentSection itemId="i1" />);

    expect(await screen.findByText(/No comments yet/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toBeInTheDocument();
  });
});