import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import api from "../api/client";
import ServerWakeBanner from "./ServerWakeBanner";

vi.mock("../api/client", () => ({
  default: { get: vi.fn() },
  API_BASE: "https://api.example.com",
}));

afterEach(() => {
  vi.useRealTimers();
});

const serverDown = () => window.dispatchEvent(new Event("api-unreachable"));

function renderAt(path = "/browse?location=EOE") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ServerWakeBanner />
    </MemoryRouter>
  );
}

describe("ServerWakeBanner", () => {
  it("shows nothing while the server is answering", () => {
    api.get.mockResolvedValue({});
    renderAt();

    expect(screen.queryByText("The demo server is asleep")).not.toBeInTheDocument();
  });

  it("offers a way to wake the server that brings you back to this page", () => {
    api.get.mockResolvedValue({});
    renderAt();

    act(serverDown);

    expect(screen.getByText("The demo server is asleep")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Wake the server" })).toHaveAttribute(
      "href",
      "/wake?return=%2Fbrowse%3Flocation%3DEOE"
    );
  });

  it("tells you when the server is awake again", async () => {
    vi.useFakeTimers();
    api.get.mockResolvedValue({});
    renderAt();

    act(serverDown);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(4000);
    });

    expect(screen.getByText("The server is awake")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reload page" })).toBeInTheDocument();
  });

  it("can be hidden", async () => {
    api.get.mockResolvedValue({});
    const user = userEvent.setup();
    renderAt();

    act(serverDown);
    await user.click(screen.getByRole("button", { name: "Hide" }));

    expect(screen.queryByText("The demo server is asleep")).not.toBeInTheDocument();
  });

  it("stays out of the way on the wake page", () => {
    api.get.mockResolvedValue({});
    renderAt("/wake?return=%2Fbrowse");

    act(serverDown);

    expect(screen.queryByText("The demo server is asleep")).not.toBeInTheDocument();
  });
});