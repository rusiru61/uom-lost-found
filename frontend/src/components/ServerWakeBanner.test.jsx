import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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

describe("ServerWakeBanner", () => {
  it("shows nothing while the server is answering", () => {
    api.get.mockResolvedValue({});
    render(<ServerWakeBanner />);

    expect(screen.queryByText("The demo server is asleep")).not.toBeInTheDocument();
  });

  it("explains the sleeping server and links to wake it", () => {
    api.get.mockResolvedValue({});
    render(<ServerWakeBanner />);

    act(serverDown);

    expect(screen.getByText("The demo server is asleep")).toBeInTheDocument();
    const wake = screen.getByRole("link", { name: "Wake the server" });
    expect(wake).toHaveAttribute("href", "https://api.example.com/");
    expect(wake).toHaveAttribute("target", "_blank");
  });

  it("tells you when the server is awake again", async () => {
    vi.useFakeTimers();
    api.get.mockResolvedValue({});
    render(<ServerWakeBanner />);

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
    render(<ServerWakeBanner />);

    act(serverDown);
    await user.click(screen.getByRole("button", { name: "Hide" }));

    expect(screen.queryByText("The demo server is asleep")).not.toBeInTheDocument();
  });
});