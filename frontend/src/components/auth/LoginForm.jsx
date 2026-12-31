import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

import { faceReveal, fadeUp } from "../../animations/authAnimations";
import { login as loginRequest, resendVerification } from "../../api/auth";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../lib/errors";
import { useToast } from "../ui/Toast";

import AuthHeader from "./AuthHeader";
import AuthField from "./AuthField";
import AuthButton from "./AuthButton";
import SwitchButton from "./SwitchButton";
import DemoLogins from "./DemoLogins";

function LoginForm({ active, onSwitch }) {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { login } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [unverified, setUnverified] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setUnverified(false);
    setError("");

    if (!form.email.trim() || !form.password) {
      setError("Enter your email and password.");
      return;
    }

    setLoading(true);
    try {
      const data = await loginRequest({
        email: form.email.trim(),
        password: form.password,
      });
      login(data.access_token, data.refresh_token);
      toast.success("Welcome back");
      navigate(location.state?.from?.pathname || "/browse", { replace: true });
    } catch (err) {
      const message = getErrorMessage(err, "Login failed. Check your email and password.");
      // A suspended account also gets a 403, and a new link wouldn't help it
      setUnverified(err.response?.status === 403 && message.startsWith("Verify your email"));
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    try {
      await resendVerification(form.email.trim());
      toast.success("If that account needs verifying, a new link is on its way.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't send the email. Try again."));
    }
  }

  return (
    <motion.div
      variants={faceReveal}
      initial="initial"
      animate={active ? "animate" : "initial"}
    >
      <AuthHeader
        icon="lock"
        title="Welcome back"
        subtitle="Log in to post items and send claims"
      />

      <form
        onSubmit={handleSubmit}
        noValidate
        style={{ display: "flex", flexDirection: "column", gap: 16 }}
      >
        <AuthField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />

        <AuthField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />

        <div style={{ textAlign: "right", marginTop: -8 }}>
          <Link
            to="/forgot-password"
            className="text-sm font-semibold text-brand-600 hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <AuthButton loading={loading}>Log in</AuthButton>

        {error && (
          <motion.p
            role="alert"
            initial={{ opacity: 0, x: 0 }}
            animate={{ opacity: 1, x: [0, -8, 8, -6, 6, 0] }}
            transition={{ duration: 0.4 }}
            className="text-center text-sm font-semibold text-lost"
          >
            {error}
          </motion.p>
        )}

        {unverified && (
          <button
            type="button"
            onClick={handleResend}
            className="self-center text-sm font-semibold text-brand-600 hover:underline"
          >
            Resend verification email
          </button>
        )}

        <motion.div
          variants={fadeUp}
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "center",
            marginTop: 8,
            columnGap: 12,
            rowGap: 8,
          }}
        >
          <span className="text-sm text-muted">Don't have an account?</span>

          <SwitchButton
            direction="forward"
            label="Create an account"
            onClick={onSwitch}
          />
        </motion.div>
      </form>
      <DemoLogins />
    </motion.div>
  );
}

export default LoginForm;