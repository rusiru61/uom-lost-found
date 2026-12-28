import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getPushConfig, sendTestPush } from "../api/push";
import {
  currentSubscription,
  isInstalledApp,
  isIos,
  notificationPermission,
  pushSupported,
  turnOffPush,
  turnOnPush,
} from "../lib/push";
import { renderWithProviders } from "../test/render";
import PushSettings from "./PushSettings";

vi.mock("../api/push", () => ({ getPushConfig: vi.fn(), sendTestPush: vi.fn() }));
vi.mock("../lib/push", () => ({
  currentSubscription: vi.fn(),
  isInstalledApp: vi.fn(),
  isIos: vi.fn(),
  notificationPermission: vi.fn(),
  pushSupported: vi.fn(),
  turnOffPush: vi.fn(),
  turnOnPush: vi.fn(),
}));

beforeEach(() => {
  getPushConfig.mockResolvedValue({ enabled: true, public_key: "PUBKEY" });
  pushSupported.mockReturnValue(true);
  isIos.mockReturnValue(false);
  isInstalledApp.mockReturnValue(false);
  notificationPermission.mockReturnValue("default");
  currentSubscription.mockResolvedValue(null);
});

describe("PushSettings", () => {
  it("shows nothing when the server has no push set up", async () => {
    getPushConfig.mockResolvedValue({ enabled: false, public_key: null });
    renderWithProviders(<PushSettings />);

    await waitFor(() => expect(getPushConfig).toHaveBeenCalled());

    expect(screen.queryByText("Push notifications")).not.toBeInTheDocument();
  });

  it("turns notifications on for this device", async () => {
    turnOnPush.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithProviders(<PushSettings />);

    await user.click(await screen.findByRole("button", { name: "Turn on notifications" }));

    expect(turnOnPush).toHaveBeenCalledWith("PUBKEY");
    expect(
      await screen.findByText("Notifications are on for this device.")
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Turn off" })).toBeInTheDocument();
  });

  it("stays off and says so when you decline the permission prompt", async () => {
    turnOnPush.mockRejectedValue(new Error("permission-denied"));
    const user = userEvent.setup();
    renderWithProviders(<PushSettings />);

    await user.click(await screen.findByRole("button", { name: "Turn on notifications" }));

    expect(await screen.findByText("Notifications weren't allowed.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Turn on notifications" })).toBeInTheDocument();
  });

  it("sends a test notification", async () => {
    currentSubscription.mockResolvedValue({ endpoint: "https://fcm.googleapis.com/x" });
    sendTestPush.mockResolvedValue({ devices: 1 });
    const user = userEvent.setup();
    renderWithProviders(<PushSettings />);

    await user.click(await screen.findByRole("button", { name: "Send a test" }));

    expect(sendTestPush).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(/Test sent/)).toBeInTheDocument();
  });

  it("turns notifications off again", async () => {
    currentSubscription.mockResolvedValue({ endpoint: "https://fcm.googleapis.com/x" });
    turnOffPush.mockResolvedValue();
    const user = userEvent.setup();
    renderWithProviders(<PushSettings />);

    await user.click(await screen.findByRole("button", { name: "Turn off" }));

    expect(turnOffPush).toHaveBeenCalledTimes(1);
    expect(
      await screen.findByRole("button", { name: "Turn on notifications" })
    ).toBeInTheDocument();
  });

  it("explains what to do when notifications are blocked", async () => {
    notificationPermission.mockReturnValue("denied");
    renderWithProviders(<PushSettings />);

    expect(await screen.findByText(/blocked for this site/)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Turn on notifications" })
    ).not.toBeInTheDocument();
  });

  it("tells iPhone visitors to add the site to their Home Screen first", async () => {
    pushSupported.mockReturnValue(false);
    isIos.mockReturnValue(true);
    renderWithProviders(<PushSettings />);

    expect(await screen.findByText(/Add to Home Screen/)).toBeInTheDocument();
  });

  it("says so when the browser can't show notifications at all", async () => {
    pushSupported.mockReturnValue(false);
    renderWithProviders(<PushSettings />);

    expect(await screen.findByText("This browser can't show notifications.")).toBeInTheDocument();
  });
});