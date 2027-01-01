import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { renderWithProviders } from "../test/render";
import Privacy from "./Privacy";

describe("Privacy", () => {
  it("names the services and says how to reach us", () => {
    renderWithProviders(<Privacy />);

    expect(screen.getByText(/MongoDB Atlas/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /@gmail\.com/ })).toHaveAttribute(
      "href",
      "mailto:weraheraweerasekara@gmail.com"
    );
  });
});