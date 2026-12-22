import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import api from "../api/client";
import { visit } from "../lib/wake";
import Wake from "./Wake";

vi.mock("../api/client", () => ({
  default: { get: vi.fn() },
  API_BASE: "https://api.example.com",
}));

vi.mock("../lib/wake", async (importOriginal) => ({
  ...(await importOriginal()),
  visit: vi.fn(),
}));

function renderAt(url) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/wake" element={<Wake />} />
        <Route path="/marketplace" element={<p>Marketplace page</p>} />
        <Route path="/browse" element={<p>Browse page</p>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("Wake page", () => {
  it("sends you straight back when the server is already awake", async () => {
    api.get.mockResolvedValue({});
    renderAt("/wake?return=%2Fmarketplace");

    expect(await screen.findByText("Marketplace page")).toBeInTheDocument();
  });

  it("explains the wait and takes you to the API to wake it, asking to come back", async () => {
    api.get.mockRejectedValue(new Error("Network Error"));
    const user = userEvent.setup();
    renderAt("/wake?return=%2Fmarketplace");

    await user.click(await screen.findByRole("button", { name: "Wake the server" }));

    expect(visit).toHaveBeenCalledWith(
      `https://api.example.com/wake?return=${encodeURIComponent(
        `${window.location.origin}/marketplace`
      )}`
    );
  });

  it("ignores a return address that points to another site", async () => {
    api.get.mockResolvedValue({});
    renderAt("/wake?return=https%3A%2F%2Fevil.example");

    expect(await screen.findByText("Browse page")).toBeInTheDocument();
  });
});