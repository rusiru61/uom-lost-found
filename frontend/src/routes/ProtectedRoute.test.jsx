import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { AuthProvider } from "../context/AuthContext";
import { makeToken } from "../test/helpers";
import ProtectedRoute from "./ProtectedRoute";

function renderAt(path) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<p>Login page</p>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/private" element={<p>Secret page</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

describe("ProtectedRoute", () => {
  it("sends guests to the login page", () => {
    renderAt("/private");

    expect(screen.getByText("Login page")).toBeInTheDocument();
    expect(screen.queryByText("Secret page")).not.toBeInTheDocument();
  });

  it("lets logged-in users through", () => {
    localStorage.setItem("access_token", makeToken("abc123"));
    renderAt("/private");

    expect(screen.getByText("Secret page")).toBeInTheDocument();
  });
});