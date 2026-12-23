import { useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle2, Moon, TriangleAlert } from "lucide-react";

import api, { API_BASE } from "../api/client";
import Button from "../components/ui/Button";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { estimateProgress, safeReturnPath } from "../lib/wake";

const CHECK_TIMEOUT_MS = 8000;
const POLL_MS = 3000;
const TICK_MS = 250;
const SLOW_AFTER_MS = 25000;
const GIVE_UP_AFTER_MS = 150000;
const FINISH_PAUSE_MS = 800;

function Shell({ children }) {
  return (
    <div className="min-h-screen bg-backdrop p-3 md:p-8">
      <div className="mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-3xl flex-col items-center justify-center rounded-[2rem] bg-cream px-6 py-16 text-center md:min-h-[calc(100vh-4rem)] md:rounded-[2.5rem]">
        <p className="mb-8 text-sm font-extrabold tracking-tight">UoM Lost&amp;Found</p>
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}

function Wake() {
  useDocumentTitle("Wake the server");
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const returnPath = safeReturnPath(params.get("return"));
  const knownAsleep = useLocation().state?.asleep === true;

  // checking -> idle -> waking -> done, or waking -> failed
  const [phase, setPhase] = useState(knownAsleep ? "idle" : "checking");
  const [elapsed, setElapsed] = useState(0);
  const [wakeId, setWakeId] = useState(0);

  // If the server is already awake, there's nothing to do here
  useEffect(() => {
    let cancelled = false;

    api
      .get("/", { timeout: CHECK_TIMEOUT_MS })
      .then(() => {
        if (!cancelled) navigate(returnPath, { replace: true });
      })
      .catch(() => {
        // Don't undo a click that happened while this check was still running
        if (!cancelled) setPhase((p) => (p === "checking" ? "idle" : p));
      });

    return () => {
      cancelled = true;
    };
  }, [navigate, returnPath]);

  // While waking: move the bar, and ask the server every few seconds if it's up
  useEffect(() => {
    if (phase !== "waking") return;

    const startedAt = Date.now();
    let finished = false;

    const tick = setInterval(() => setElapsed(Date.now() - startedAt), TICK_MS);

    const poll = setInterval(async () => {
      try {
        await api.get("/", { timeout: CHECK_TIMEOUT_MS });
        if (!finished) {
          finished = true;
          setPhase("done");
        }
      } catch {
        // still asleep
      }
    }, POLL_MS);

    const giveUp = setTimeout(() => {
      if (!finished) {
        finished = true;
        setPhase("failed");
      }
    }, GIVE_UP_AFTER_MS);

    return () => {
      finished = true;
      clearInterval(tick);
      clearInterval(poll);
      clearTimeout(giveUp);
    };
  }, [phase, wakeId]);

  // Show 100% for a moment, then go back
  useEffect(() => {
    if (phase !== "done") return;

    const timer = setTimeout(
      () => navigate(returnPath, { replace: true }),
      FINISH_PAUSE_MS
    );
    return () => clearTimeout(timer);
  }, [phase, navigate, returnPath]);

  function startWaking() {
    setElapsed(0);
    setWakeId(Date.now());
    setPhase("waking");
  }

  if (phase === "checking") {
    return (
      <Shell>
        <p className="text-muted">Checking the server...</p>
      </Shell>
    );
  }

  if (phase === "idle") {
    return (
      <Shell>
        <Moon className="mx-auto text-brand-500" size={40} />
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight">
          The demo server is asleep
        </h1>
        <p className="mt-3 text-muted">
          This demo runs on a free host that puts the server to sleep when nobody
          is using it. Waking it takes about a minute, and you'll stay right here
          while it happens.
        </p>
        <Button size="lg" className="mt-8" onClick={startWaking}>
          Wake the server
        </Button>
      </Shell>
    );
  }

  if (phase === "failed") {
    return (
      <Shell>
        <TriangleAlert className="mx-auto text-lost" size={40} />
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight">
          The server didn't start
        </h1>
        <p className="mt-3 text-muted">
          The free host may have used up its running hours for this month, or it's
          having a problem. Try again in a few minutes.
        </p>
        <Button size="lg" className="mt-8" onClick={startWaking}>
          Try again
        </Button>
      </Shell>
    );
  }

  const done = phase === "done";
  const percent = done ? 100 : Math.round(estimateProgress(elapsed));
  const slow = !done && elapsed >= SLOW_AFTER_MS;

  return (
    <Shell>
      {/* The request that wakes the host. Invisible: you never see its page. */}
      {!done && (
        <iframe
          src={`${API_BASE}/?wake=${wakeId}`}
          title="Server wake-up request"
          aria-hidden="true"
          tabIndex={-1}
          sandbox="allow-scripts allow-same-origin"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute h-0 w-0 border-0 opacity-0"
        />
      )}

      {done ? (
        <CheckCircle2 className="mx-auto text-found" size={40} />
      ) : (
        <Moon className="mx-auto text-brand-500" size={40} />
      )}

      <h1 className="mt-4 text-3xl font-extrabold tracking-tight">
        {done ? "The server is awake" : "Waking up the server..."}
      </h1>

      <div
        role="progressbar"
        aria-label="Waking the server"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="mt-8"
      >
        <div className="h-3 w-full overflow-hidden rounded-full bg-brand-50">
          <div
            className="h-full rounded-full bg-brand-gradient transition-[width] duration-300 ease-out"
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="mt-2 text-sm font-semibold">{percent}%</p>
      </div>

      <p className="mt-4 text-sm text-muted">
        {done
          ? "Taking you back..."
          : "This usually takes about a minute. The bar is an estimate, and it jumps to 100% when the server is ready."}
      </p>

      {slow && (
        <div className="mt-6 rounded-2xl bg-white p-4 text-left text-sm">
          <p className="font-semibold">Taking longer than a minute?</p>
          <p className="mt-1 text-muted">
            If the bar seems stuck, open the server directly. The host's own page
            appears in a new tab and may show account or pricing details you can
            ignore. Close it once it loads, and this page will carry on by itself.
          </p>
          <Button
            href={`${API_BASE}/`}
            target="_blank"
            rel="noopener noreferrer"
            variant="secondary"
            size="sm"
            className="mt-3"
          >
            Open the server directly
          </Button>
        </div>
      )}
    </Shell>
  );
}

export default Wake;