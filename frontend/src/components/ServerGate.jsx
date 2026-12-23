import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import api, { looksLikeSleepingServer } from "../api/client";

const CHECK_TIMEOUT_MS = 8000;

const wakeAddress = (path) => `/wake?return=${encodeURIComponent(path)}`;

/**
 * Checks the API once when the site opens. If the free host has put it to sleep,
 * the visitor goes straight to the wake page instead of seeing a broken app.
 */
function ServerGate({ children }) {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();

  // The wake page does its own check, so don't hold it up
  const [checked, setChecked] = useState(() => pathname === "/wake");
  const [opened] = useState(() => pathname + search);

  // When the site opens: is the server awake?
  useEffect(() => {
    if (checked) return;
    let cancelled = false;

    api
      .get("/", { timeout: CHECK_TIMEOUT_MS })
      .catch((error) => {
        if (!cancelled && looksLikeSleepingServer(error)) {
          navigate(wakeAddress(opened), { replace: true });
        }
      })
      .finally(() => {
        if (!cancelled) setChecked(true);
      });

    return () => {
      cancelled = true;
    };
  }, [checked, opened, navigate]);

  // Later: the server fell asleep while someone was browsing
  useEffect(() => {
    if (pathname === "/wake") return;

    function onUnreachable() {
      navigate(wakeAddress(pathname + search), { replace: true });
    }

    window.addEventListener("api-unreachable", onUnreachable);
    return () => window.removeEventListener("api-unreachable", onUnreachable);
  }, [pathname, search, navigate]);

  if (!checked) {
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