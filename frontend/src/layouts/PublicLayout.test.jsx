import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { AuthProvider } from "../context/AuthContext";
import { useIsAdmin } from "../hooks/useIsAdmin";
import { useUnreadMessages } from "../hooks/useUnreadMessages";
import { makeToken } from "../test/helpers";
import PublicLayout from "./PublicLayout";

vi.mock("../hooks/useIsAdmin", () => ({ useIsAdmin: vi.fn() }));
vi.mock("../hooks/useUnreadMessages", () => ({ useUnreadMessages: vi.fn() }));

function renderLanding() {
  useIsAdmin.mockReturnValue({ isAdmin: false, ready: true });
  useUnreadMessages.mockReturnValue(0);

  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<p>Landing content</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

describe("PublicLayout", () => {
  it("shows the same navigation as the other pages", () => {
    renderLanding();

    expect(screen.getByText("Landing content")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Browse" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "Market" }).length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: "Register" })).toBeInTheDocument();
  });

  it("shows the profile icon when you're logged in", () => {
    localStorage.setItem("access_token", makeToken("user1"));
    renderLanding();

    expect(screen.getByRole("link", { name: "Your profile" })).toBeInTheDocument();
  });
});