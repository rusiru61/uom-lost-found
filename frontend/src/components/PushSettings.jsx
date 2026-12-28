import { useEffect, useState } from "react";
import { Bell } from "lucide-react";

import { getPushConfig, sendTestPush } from "../api/push";
import { getErrorMessage } from "../lib/errors";
import {
  currentSubscription,
  isInstalledApp,
  isIos,
  notificationPermission,
  pushSupported,
  turnOffPush,
  turnOnPush,
} from "../lib/push";
import Button from "./ui/Button";
import { useToast } from "./ui/Toast";

async function findOutState() {
  let config;
  try {
    config = await getPushConfig();
  } catch {
    return { phase: "hidden" };
  }

  if (!config?.enabled) return { phase: "hidden" };

  const publicKey = config.public_key;

  if (!pushSupported()) {
    return { phase: isIos() && !isInstalledApp() ? "needs-install" : "unsupported", publicKey };
  }
  if (notificationPermission() === "denied") return { phase: "blocked", publicKey };

  const subscription = await currentSubscription();
  return { phase: subscription ? "on" : "off", publicKey };
}

const TEXT = {
  off: "Get a notification on this device for new messages, claims and saved-search matches, even when the site is closed.",
  on: "Notifications are on for this device.",
  blocked:
    "Notifications are blocked for this site. Allow them in your browser's site settings, then come back.",
  unsupported: "This browser can't show notifications.",
  "needs-install":
    "On iPhone and iPad, notifications work once the site is on your Home Screen: tap Share, then Add to Home Screen, and open it from there.",
};

function PushSettings() {
  const toast = useToast();
  const [state, setState] = useState({ phase: "loading" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;

    findOutState()
      .then((result) => {
        if (!cancelled) setState(result);
      })
      .catch(() => {
        if (!cancelled) setState({ phase: "hidden" });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const setPhase = (phase) => setState((s) => ({ ...s, phase }));

  async function turnOn() {
    setBusy(true);
    try {
      await turnOnPush(state.publicKey);
      setPhase("on");
      toast.success("Notifications are on for this device");
    } catch (err) {
      if (err.message === "permission-denied") {
        setPhase(notificationPermission() === "denied" ? "blocked" : "off");
        toast.error("Notifications weren't allowed.");
      } else {
        toast.error(getErrorMessage(err, "Couldn't turn on notifications. Try again."));
      }
    } finally {
      setBusy(false);
    }
  }

  async function turnOff() {
    setBusy(true);
    try {
      await turnOffPush();
      setPhase("off");
      toast.success("Notifications are off for this device");
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't turn off notifications. Try again."));
    } finally {
      setBusy(false);
    }
  }

  async function sendTest() {
    setBusy(true);
    try {
      const { devices } = await sendTestPush();
      toast[devices > 0 ? "success" : "error"](
        devices > 0
          ? "Test sent. It should arrive in a moment."
          : "No device accepted the test. Try turning notifications off and on again."
      );
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't send the test. Try again."));
    } finally {
      setBusy(false);
    }
  }

  const { phase } = state;
  if (phase === "loading" || phase === "hidden") return null;

  return (
    <section className="mt-6 rounded-card border border-line bg-white p-6 md:p-8">
      <div className="flex items-center gap-3">
        <Bell className="text-brand-500" size={22} />
        <h2 className="text-xl font-bold tracking-tight">Push notifications</h2>
      </div>

      <p className="mt-2 text-sm text-muted">{TEXT[phase]}</p>

      {phase === "off" && (
        <Button className="mt-5" disabled={busy} onClick={turnOn}>
          Turn on notifications
        </Button>
      )}

      {phase === "on" && (
        <div className="mt-5 flex flex-wrap gap-3">
          <Button variant="secondary" disabled={busy} onClick={sendTest}>
            Send a test
          </Button>
          <Button variant="ghost" disabled={busy} onClick={turnOff} className="border border-red-500 text-red-500 hover:bg-red-50 hover:text-red-500 transition-colors">
            Turn off
          </Button>
        </div>
      )}
    </section>
  );
}

export default PushSettings;