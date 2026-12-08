import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";

import { faceReveal, fadeUp } from "../animations/authAnimations";
import { checkResetToken, resetPassword } from "../api/auth";
import AuthButton from "../components/auth/AuthButton";
import AuthCard from "../components/auth/AuthCard";
import AuthField from "../components/auth/AuthField";
import AuthHeader from "../components/auth/AuthHeader";
import Button from "../components/ui/Button";
import { useToast } from "../components/ui/Toast";
import { getErrorMessage } from "../lib/errors";
import { validatePassword } from "../lib/validation";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

function ResetPassword() {
  useDocumentTitle("Reset password");
  const [params] = useSearchParams();
  const token = params.get("token");
  const navigate = useNavigate();
  const toast = useToast();

  // checking -> ready | invalid
  const [status, setStatus] = useState(token ? "checking" : "invalid");

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    checkResetToken(token)
      .then(() => {
        if (!cancelled) setStatus("ready");
      })
      .catch((err) => {
        // Only a rejected link is "invalid"; a network problem still shows the form
        if (!cancelled) setStatus(err.response?.status === 400 ? "invalid" : "ready");
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");

    const next = {
      password: validatePassword(password),
      confirm: password === confirm ? "" : "Passwords do not match.",
    };
    setErrors(next);
    if (next.password || next.confirm) return;

    setLoading(true);
    try {
      await resetPassword(token, password);
      toast.success("Password updated. Log in with your new password.");
      navigate("/login", { replace: true });
    } catch (err) {
      setMessage(getErrorMessage(err, "Couldn't reset your password. Try again."));
    } finally {
      setLoading(false);
    }
  }

  if (status === "checking") {
    return (
      <AuthCard>
        <p className="text-center text-muted">Checking your link...</p>
      </AuthCard>
    );
  }

  if (status === "invalid") {
    return (
      <AuthCard>
        <div className="text-center">
          <h1 className="text-3xl font-extrabold tracking-tight">
            This link can't be used
          </h1>
          <p className="mt-2 text-muted">
            It has already been used or has expired. Reset links work once and
            last one hour.
          </p>
          <Button to="/forgot-password" className="mt-6">
            Request a new link
          </Button>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard>
      <motion.div variants={faceReveal} initial="initial" animate="animate">
        <AuthHeader
          icon="lock"
          title="Choose a new password"
          subtitle="Use at least 8 characters"
        />

        <form
          onSubmit={handleSubmit}
          noValidate
          style={{ display: "flex", flexDirection: "column", gap: 16 }}
        >
          <AuthField
            label="New password"
            name="password"
            type="password"
            autoComplete="new-password"
            value={password}
            error={errors.password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <AuthField
            label="Confirm new password"
            name="confirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            error={errors.confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />

          <AuthButton loading={loading}>Update password</AuthButton>

          {message && (
            <motion.p
              role="alert"
              variants={fadeUp}
              className="text-center text-sm font-semibold text-lost"
            >
              {message}{" "}
              <Link to="/forgot-password" className="text-brand-600 underline">
                Request a new link
              </Link>
            </motion.p>
          )}
        </form>
      </motion.div>
    </AuthCard>
  );
}

export default ResetPassword;