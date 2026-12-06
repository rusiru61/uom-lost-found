import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";

import { faceReveal, fadeUp } from "../animations/authAnimations";
import { resetPassword } from "../api/auth";
import AuthButton from "../components/auth/AuthButton";
import AuthCard from "../components/auth/AuthCard";
import AuthField from "../components/auth/AuthField";
import AuthHeader from "../components/auth/AuthHeader";
import { useToast } from "../components/ui/Toast";
import { getErrorMessage } from "../lib/errors";
import { validatePassword } from "../lib/validation";

function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const navigate = useNavigate();
  const toast = useToast();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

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

  return (
    <AuthCard>
      <motion.div variants={faceReveal} initial="initial" animate="animate">
        <AuthHeader
          icon="lock"
          title="Choose a new password"
          subtitle="Use at least 8 characters"
        />

        {!token ? (
          <p className="text-sm text-muted">
            This reset link is incomplete.{" "}
            <Link
              to="/forgot-password"
              className="font-semibold text-brand-600 hover:underline"
            >
              Request a new one
            </Link>
          </p>
        ) : (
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
                <Link
                  to="/forgot-password"
                  className="text-brand-600 underline"
                >
                  Request a new link
                </Link>
              </motion.p>
            )}
          </form>
        )}
      </motion.div>
    </AuthCard>
  );
}

export default ResetPassword;