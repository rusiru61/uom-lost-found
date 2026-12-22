import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Moon } from "lucide-react";

import api, { API_BASE } from "../api/client";
import Button from "../components/ui/Button";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { safeReturnPath, visit, wakeUrl } from "../lib/wake";

function Wake() {
  useDocumentTitle("Wake the server");
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const returnPath = safeReturnPath(params.get("return"));

  const [status, setStatus] = useState("checking"); // checking | asleep

  // If the server is already awake, there's nothing to do here
  useEffect(() => {
    let cancelled = false;

    api
      .get("/")
      .then(() => {
        if (!cancelled) navigate(returnPath, { replace: true });
      })
      .catch(() => {
        if (!cancelled) setStatus("asleep");
      });

    return () => {
      cancelled = true;
    };
  }, [navigate, returnPath]);

  function wake() {
    visit(wakeUrl(API_BASE, window.location.origin, returnPath));
  }

  if (status === "checking") {
    return <p className="m-auto px-6 py-16 text-muted">Checking the server...</p>;
  }

  return (
    <div className="mx-auto my-auto max-w-md px-6 py-16 text-center">
      <Moon className="mx-auto text-brand-500" size={40} />

      <h1 className="mt-4 text-3xl font-extrabold tracking-tight">
        The demo server is asleep
      </h1>

      <p className="mt-3 text-muted">
        This demo runs on a free host that sleeps when nobody is using it. Waking
        it takes about a minute. When you click the button you'll see a loading
        page from the host, and then you'll be brought back to where you were.
      </p>

      <Button size="lg" className="mt-8" onClick={wake}>
        Wake the server
      </Button>

      <p className="mt-6 text-xs text-muted">
        If you end up on a page of plain text instead, go back to the site and
        try once more.
      </p>

      <Button to="/" variant="ghost" size="sm" className="mt-4">
        Go to the home page
      </Button>
    </div>
  );
}

export default Wake;