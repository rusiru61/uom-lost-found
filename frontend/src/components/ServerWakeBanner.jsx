import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { CheckCircle2, Moon } from "lucide-react";

import api from "../api/client";
import Button from "./ui/Button";

const POLL_MS = 4000;

function ServerWakeBanner() {
  const { pathname, search } = useLocation();
  const [status, setStatus] = useState("hidden"); // hidden | asleep | ready

  // Listen for failed requests, and check the server once when the site opens
  useEffect(() => {
    const onDown = () => setStatus((s) => (s === "hidden" ? "asleep" : s));
    window.addEventListener("api-unreachable", onDown);

    api.get("/").catch(() => {});

    return () => window.removeEventListener("api-unreachable", onDown);
  }, []);

  // While it's asleep, keep checking until it answers
  useEffect(() => {
    if (status !== "asleep") return;

    let cancelled = false;
    const timer = setInterval(() => {
      api
        .get("/")
        .then(() => {
          if (!cancelled) setStatus("ready");
        })
        .catch(() => {});
    }, POLL_MS);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [status]);

  // The wake page does this job itself
  if (status === "hidden" || pathname === "/wake") return null;

  return (
    <div
      role="status"
      className="fixed inset-x-0 top-24 z-[60] mx-auto w-[calc(100%-2rem)] max-w-lg rounded-card border border-line bg-white p-5 shadow-soft"
    >
      {status === "asleep" ? (
        <>
          <div className="flex items-center gap-3">
            <Moon className="shrink-0 text-brand-500" size={24} />
            <h2 className="text-lg font-bold tracking-tight">
              The demo server is asleep
            </h2>
          </div>

          <p className="mt-2 text-sm text-muted">
            This demo runs on a free host that sleeps when nobody is using it.
            Click the button, wait about a minute while the host wakes up, and
            you'll be brought right back here.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button
              to={`/wake?return=${encodeURIComponent(pathname + search)}`}
              size="sm"
            >
              Wake the server
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setStatus("hidden")}>
              Hide
            </Button>
          </div>

          <p className="mt-3 text-xs text-muted">Checking every few seconds...</p>
        </>
      ) : (
        <>
          <div className="flex items-center gap-3">
            <CheckCircle2 className="shrink-0 text-found" size={24} />
            <h2 className="text-lg font-bold tracking-tight">The server is awake</h2>
          </div>

          <p className="mt-2 text-sm text-muted">
            Reload the page to load your data.
          </p>

          <div className="mt-4 flex gap-2">
            <Button size="sm" onClick={() => window.location.reload()}>
              Reload page
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setStatus("hidden")}>
              Hide
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

export default ServerWakeBanner;