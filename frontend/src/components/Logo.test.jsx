import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { renderWithProviders } from "../test/render";
import Logo from "./Logo";

describe("Logo", () => {
  it("spells out the full name with spaces and links home", () => {
    renderWithProviders(<Logo />);

    expect(screen.getByRole("link", { name: "UoM Lost & Found" })).toHaveAttribute(
      "href",
      "/"
    );
  });
});