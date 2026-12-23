import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Badge from "./Badge";

describe("Badge", () => {
  it("shows the status as text", () => {
    render(<Badge status="found" />);

    expect(screen.getByText("found")).toBeInTheDocument();
  });

  it("draws a pending badge as white with a yellow border", () => {
    render(<Badge status="pending" />);

    expect(screen.getByText("pending")).toHaveClass("bg-white", "border-amber-400");
  });

  it("gives every badge a border, so they all have the same height", () => {
    const { rerender } = render(<Badge status="approved" />);
    expect(screen.getByText("approved")).toHaveClass("border");

    rerender(<Badge status="pending" />);
    expect(screen.getByText("pending")).toHaveClass("border");
  });
});