import { act, render, screen } from "@testing-library/react";
import { useEffect } from "react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import api from "../api/client";
import ServerGate from "./ServerGate";

vi.mock("../api/client", () => ({
  default: { get: vi.fn() },
  looksLikeSleepingServer: (error) =>
    !error.response || [502, 503, 504].includes(error.response.status),
}));

// Every place the app was actually shown, in order
let seen = [];

beforeEach(() => {
  seen = [];
});

function Where() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    seen.push(pathname);
  });

  return <p>{`at ${pathname}${search}`}</p>;
}

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ServerGate>
        <Routes>
          <Route path="*" element={<Where />} />
        </Routes>
      </ServerGate>
    </MemoryRouter>
  );
}

describe("ServerGate", () => {
  it("shows the app once the server answers", async () => {
    api.get.mockResolvedValue({});
    renderAt("/browse?location=EOE");

    expect(screen.getByRole("status")).toHaveTextContent("Checking the server...");
    expect(await screen.findByText("at /browse?location=EOE")).toBeInTheDocument();
  });

  it("sends visitors to the wake page, remembering where they were going", async () => {
    api.get.mockRejectedValue(new Error("Network Error"));
    renderAt("/marketplace?category=Books");

    expect(
      await screen.findByText("at /wake?return=%2Fmarketplace%3Fcategory%3DBooks")
    ).toBeInTheDocument();
  });

  it("never shows the page they asked for on the way to the wake page", async () => {
    api.get.mockRejectedValue(new Error("Network Error"));
    renderAt("/marketplace");

    await screen.findByText(/^at \/wake/);

    expect(seen).not.toContain("/marketplace");
  });

  it("doesn't check the server again on the wake page itself", async () => {
    renderAt("/wake?return=%2F");

    expect(await screen.findByText("at /wake?return=%2F")).toBeInTheDocument();
    expect(api.get).not.toHaveBeenCalled();
  });

  it("moves to the wake page if the server falls asleep while someone is browsing", async () => {
    api.get.mockResolvedValue({});
    renderAt("/browse");
    await screen.findByText("at /browse");

    act(() => {
      window.dispatchEvent(new Event("api-unreachable"));
    });

    expect(await screen.findByText("at /wake?return=%2Fbrowse")).toBeInTheDocument();
  });
});