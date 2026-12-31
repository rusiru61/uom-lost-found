import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { logoutEverywhere, logoutSession } from "../api/auth";
import { getProfile, updateProfile } from "../api/profile";
import { makeToken } from "../test/helpers";
import { renderWithProviders } from "../test/render";
import Profile from "./Profile";
import { getPushConfig } from "../api/push";

vi.mock("../api/auth", () => ({ logoutEverywhere: vi.fn(), logoutSession: vi.fn() }));
vi.mock("../api/profile", () => ({ getProfile: vi.fn(), updateProfile: vi.fn() }));
vi.mock("../api/push", () => ({ getPushConfig: vi.fn() }));

beforeEach(() => {
  localStorage.setItem("access_token", makeToken("u1"));
  localStorage.setItem("refresh_token", "refresh-abc");
  logoutSession.mockResolvedValue({});
  getProfile.mockResolvedValue({
    id: "u1",
    name: "Nimal",
    email: "nimal@example.com",
    phone: null,
    email_notifications: true,
    is_admin: false,
  });
  getPushConfig.mockResolvedValue({ enabled: false, public_key: null });
});

describe("Profile page", () => {
  it("logs you out of every device", async () => {
    logoutEverywhere.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithProviders(<Profile />);

    await user.click(await screen.findByRole("button", { name: "Log out of all devices" }));

    expect(logoutEverywhere).toHaveBeenCalledTimes(1);
    expect(await screen.findByText("Logged out of all devices")).toBeInTheDocument();
    expect(localStorage.getItem("access_token")).toBeNull();
    expect(localStorage.getItem("refresh_token")).toBeNull();
  });

  it("keeps you logged in and says why when it didn't work", async () => {
    logoutEverywhere.mockRejectedValue({ response: { data: { detail: "Invalid token" } } });
    const user = userEvent.setup();
    renderWithProviders(<Profile />);

    await user.click(await screen.findByRole("button", { name: "Log out of all devices" }));

    expect(await screen.findByText("Invalid token")).toBeInTheDocument();
    expect(localStorage.getItem("access_token")).not.toBeNull();
  });

  it("saves the read receipts choice", async () => {
    updateProfile.mockResolvedValue({ name: "Nimal", read_receipts: false });
    const user = userEvent.setup();
    renderWithProviders(<Profile />);

    await user.click(await screen.findByRole("checkbox", { name: /Read receipts/ }));
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(updateProfile).toHaveBeenCalledWith(
      expect.objectContaining({ read_receipts: false })
    );
  });
});