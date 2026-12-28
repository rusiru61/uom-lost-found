import { afterEach, describe, expect, it, vi } from "vitest";

import { removePushSubscription } from "../api/push";
import {
  forgetThisDevice,
  isInstalledApp,
  isIos,
  pushSupported,
  urlBase64ToUint8Array,
} from "./push";

vi.mock("../api/push", () => ({
  removePushSubscription: vi.fn(),
  savePushSubscription: vi.fn(),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  delete navigator.serviceWorker;
});

function pretendTheBrowserSupportsPush(registration) {
  vi.stubGlobal("PushManager", class {});
  vi.stubGlobal("Notification", class {});
  Object.defineProperty(navigator, "serviceWorker", {
    value: { getRegistration: vi.fn().mockResolvedValue(registration) },
    configurable: true,
  });
}

describe("push helpers", () => {
  it("turns the server's public key into the bytes the browser wants", () => {
    expect([...urlBase64ToUint8Array("AQID")]).toEqual([1, 2, 3]);
    expect([...urlBase64ToUint8Array("-_8")]).toEqual([251, 255]); // URL-safe letters, no padding
  });

  it("knows when the browser can't do push", () => {
    expect(pushSupported()).toBe(false);
  });

  it("knows when the browser can do push", () => {
    pretendTheBrowserSupportsPush(undefined);

    expect(pushSupported()).toBe(true);
  });

  it("recognises iPhones and iPads", () => {
    const agent = vi.spyOn(navigator, "userAgent", "get");

    agent.mockReturnValue("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)");
    expect(isIos()).toBe(true);

    agent.mockReturnValue("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0");
    expect(isIos()).toBe(false);
  });

  it("knows when the site was opened from the Home Screen", () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true });
    expect(isInstalledApp()).toBe(true);

    window.matchMedia = vi.fn().mockReturnValue({ matches: false });
    expect(isInstalledApp()).toBe(false);
  });

  it("does nothing at logout where push isn't available", async () => {
    await forgetThisDevice("access-token");

    expect(removePushSubscription).not.toHaveBeenCalled();
  });

  it("removes this device's subscription at logout", async () => {
    const subscription = {
      endpoint: "https://fcm.googleapis.com/fcm/send/abc",
      unsubscribe: vi.fn().mockResolvedValue(true),
    };
    pretendTheBrowserSupportsPush({
      pushManager: { getSubscription: vi.fn().mockResolvedValue(subscription) },
    });
    removePushSubscription.mockResolvedValue({});

    await forgetThisDevice("access-token");

    expect(removePushSubscription).toHaveBeenCalledWith(subscription.endpoint, "access-token");
    expect(subscription.unsubscribe).toHaveBeenCalledTimes(1);
  });
});