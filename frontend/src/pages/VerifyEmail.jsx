import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { verifyEmail } from "../api/auth";
import AuthCard from "../components/auth/AuthCard";
import Button from "../components/ui/Button";
import { getErrorMessage } from "../lib/errors";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

function VerifyEmail() {
  useDocumentTitle("Verify email");
  const [params] = useSearchParams();
  const token = params.get("token");

  const [status, setStatus] = useState(token ? "working" : "failed");
  const [message, setMessage] = useState(
    token ? "" : "This verification link is incomplete."
  );
  const started = useRef(false);

  useEffect(() => {
    // The link works once, and StrictMode runs effects twice in development
    if (!token || started.current) return;
    started.current = true;

    verifyEmail(token)
      .then(() => setStatus("done"))
      .catch((err) => {
        setMessage(getErrorMessage(err, "This link is invalid or has expired."));
        setStatus("failed");
      });
  }, [token]);

  return (
    <AuthCard>
      <div className="text-center">
        {status === "working" && (
          <p className="text-muted">Verifying your email...</p>
        )}

        {status === "done" && (
          <>
            <h1 className="text-3xl font-extrabold tracking-tight">Email verified</h1>
            <p className="mt-2 text-muted">Your account is ready to use.</p>
            <Button to="/login" className="mt-6">
              Log in
            </Button>
          </>
        )}

        {status === "failed" && (
          <>
            <h1 className="text-3xl font-extrabold tracking-tight">
              Couldn't verify your email
            </h1>
            <p className="mt-2 text-muted">{message}</p>
            <p className="mt-2 text-sm text-muted">
              Log in with your password to get a new verification link.
            </p>
            <Button to="/login" variant="secondary" className="mt-6">
              Back to log in
            </Button>
          </>
        )}
      </div>
    </AuthCard>
  );
}

export default VerifyEmail;