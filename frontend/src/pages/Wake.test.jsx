import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import api from "../api/client";
import Wake from "./Wake";

vi.mock("../api/client", () => ({
  default: { get: vi.fn() },
  API_BASE: "https://api.example.com",
}));

afterEach(() => {
  vi.useRealTimers();
});

const asleep = () => api.get.mockRejectedValue(new Error("Network Error"));

async function settle(ms = 0) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

function renderAt(url) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/wake" element={<Wake />} />
        <Route path="/" element={<p>Landing page</p>} />
        <Route path="/marketplace" element={<p>Marketplace page</p>} />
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

  it("keeps you on the page, shows progress, and takes you back when the server answers", async () => {
    vi.useFakeTimers();
    asleep();
    renderAt("/wake?return=%2Fmarketplace");
    await settle();

    fireEvent.click(screen.getByRole("button", { name: "Wake the server" }));

    const frame = document.querySelector("iframe");
    expect(frame.getAttribute("src")).toMatch(/^https:\/\/api\.example\.com\/\?wake=\d+$/);
    expect(frame).toHaveAttribute("aria-hidden", "true");

    await settle(10000);
    const percent = Number(
      screen.getByRole("progressbar").getAttribute("aria-valuenow")
    );
    expect(percent).toBeGreaterThan(0);
    expect(percent).toBeLessThan(90);
    expect(screen.queryByText("Marketplace page")).not.toBeInTheDocument();

    api.get.mockResolvedValue({}); // the server wakes up
    await settle(3000);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");

    await settle(1000);
    expect(screen.getByText("Marketplace page")).toBeInTheDocument();
  });

  it("offers to open the server directly when the wait drags on", async () => {
    vi.useFakeTimers();
    asleep();
    renderAt("/wake");
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "Wake the server" }));

    await settle(20000);
    expect(
      screen.queryByRole("link", { name: "Open the server directly" })
    ).not.toBeInTheDocument();

    await settle(6000);
    const link = screen.getByRole("link", { name: "Open the server directly" });
    expect(link).toHaveAttribute("href", "https://api.example.com/");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("gives up after a few minutes and lets you try again", async () => {
    vi.useFakeTimers();
    asleep();
    renderAt("/wake");
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "Wake the server" }));

    await settle(151000);
    expect(
      screen.getByRole("heading", { name: "The server didn't start" })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(screen.getByRole("progressbar")).toBeInTheDocument();
  });

  it("ignores a return address that points to another site", async () => {
    api.get.mockResolvedValue({});
    renderAt("/wake?return=https%3A%2F%2Fevil.example");

    expect(await screen.findByText("Landing page")).toBeInTheDocument();
  });

  it("goes straight to the sleeping screen when it already knows the server is asleep", () => {
    api.get.mockReturnValue(new Promise(() => {})); // the check never finishes
    render(
      <MemoryRouter
        initialEntries={[
          { pathname: "/wake", search: "?return=%2F", state: { asleep: true } },
        ]}
      >
        <Routes>
          <Route path="/wake" element={<Wake />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole("button", { name: "Wake the server" })).toBeInTheDocument();
    expect(screen.queryByText("Checking the server...")).not.toBeInTheDocument();
  });
});