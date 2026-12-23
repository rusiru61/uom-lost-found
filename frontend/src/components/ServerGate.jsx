import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import api, { looksLikeSleepingServer } from "../api/client";

const CHECK_TIMEOUT_MS = 8000;

const wakeAddress = (path) => `/wake?return=${encodeURIComponent(path)}`;

// Tells the wake page we already know the server is asleep, so it can skip its own check
const ASLEEP = { replace: true, state: { asleep: true } };

/**
 * Checks the API once when the site opens. If the free host has put it to sleep,
 * the visitor goes straight to the wake page instead of seeing a broken app.
 */
function ServerGate({ children }) {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();

  const onWakePage = pathname === "/wake";
  const [checked, setChecked] = useState(false);
  const [opened] = useState(() => pathname + search);

  // When the site opens: is the server awake?
  useEffect(() => {
    if (checked || onWakePage) return;
    let cancelled = false;

    api
      .get("/", { timeout: CHECK_TIMEOUT_MS })
      .then(() => {
        if (!cancelled) setChecked(true);
      })
      .catch((error) => {
        if (cancelled) return;

        if (looksLikeSleepingServer(error)) {
          // Don't mark the check as done here. The app stays hidden until the wake
          // page is really showing, because router updates are low priority and
          // showing the app now would flash the page the visitor asked for.
          navigate(wakeAddress(opened), ASLEEP);
        } else {
          setChecked(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [checked, onWakePage, opened, navigate]);

  // Later: the server fell asleep while someone was browsing
  useEffect(() => {
    if (onWakePage) return;

    function onUnreachable() {
      navigate(wakeAddress(pathname + search), ASLEEP);
    }

    window.addEventListener("api-unreachable", onUnreachable);
    return () => window.removeEventListener("api-unreachable", onUnreachable);
  }, [onWakePage, pathname, search, navigate]);

  if (!checked && !onWakePage) {
    return (
      <div
        role="status"
        className="flex min-h-screen items-center justify-center bg-cream text-sm text-muted"
      >
        Checking the server...
      </div>
    );
  }

  return children;
}

export default ServerGate;