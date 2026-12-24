import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import AuthLayout from "./AuthLayout";

describe("AuthLayout", () => {
  it("has a visible way back to the home page next to the logo", () => {
    render(
      <MemoryRouter>
        <AuthLayout>
          <p>Login form</p>
        </AuthLayout>
      </MemoryRouter>
    );

    expect(screen.getByText("Login form")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "UoM Lost & Found" })).toHaveAttribute(
      "href",
      "/"
    );
  });
});