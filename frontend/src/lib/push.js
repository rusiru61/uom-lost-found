import { removePushSubscription, savePushSubscription } from "../api/push";

export function pushSupported() {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export function notificationPermission() {
  return typeof Notification === "undefined" ? "unsupported" : Notification.permission;
}

export function isIos() {
  const agent = navigator.userAgent || "";

  // iPads can pretend to be Macs, so a touch screen gives them away
  return (
    /iPhone|iPad|iPod/.test(agent) ||
    (agent.includes("Macintosh") && navigator.maxTouchPoints > 1)
  );
}

/** True when the site was opened from the Home Screen rather than a browser tab. */
export function isInstalledApp() {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    navigator.standalone === true
  );
}

/** The server's public key, in the form the browser's subscribe() wants. */
export function urlBase64ToUint8Array(base64) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));

  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}

async function registration() {
  await navigator.serviceWorker.register("/sw.js");
  return navigator.serviceWorker.ready;
}

export async function currentSubscription() {
  if (!pushSupported()) return null;

  const reg = await registration();
  return reg.pushManager.getSubscription();
}

export async function turnOnPush(publicKey) {
  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw new Error("permission-denied");

  const reg = await registration();
  const subscription =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    }));

  try {
    await savePushSubscription(subscription.toJSON());
  } catch (error) {
    // Don't leave a half-working subscription behind
    await subscription.unsubscribe().catch(() => {});
    throw error;
  }

  return subscription;
}

export async function turnOffPush() {
  const subscription = await currentSubscription();
  if (!subscription) return;

  await removePushSubscription(subscription.endpoint);
  await subscription.unsubscribe();
}

/** Called at logout, so the next person on this device doesn't get your notifications. */
export async function forgetThisDevice(accessToken) {
  if (!pushSupported() || !accessToken) return;

  const reg = await navigator.serviceWorker.getRegistration();
  const subscription = await reg?.pushManager.getSubscription();
  if (!subscription) return;

  await removePushSubscription(subscription.endpoint, accessToken);
  await subscription.unsubscribe();
}