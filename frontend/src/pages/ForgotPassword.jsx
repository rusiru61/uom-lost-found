import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

import { faceReveal, fadeUp } from "../animations/authAnimations";
import { forgotPassword } from "../api/auth";
import AuthButton from "../components/auth/AuthButton";
import AuthCard from "../components/auth/AuthCard";
import AuthField from "../components/auth/AuthField";
import AuthHeader from "../components/auth/AuthHeader";
import { getErrorMessage } from "../lib/errors";
import { validateEmail } from "../lib/validation";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

function ForgotPassword() {
  useDocumentTitle("Forgot password");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();

    const problem = validateEmail(email);
    setError(problem);
    if (problem) return;

    setLoading(true);
    try {
      await forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't send the email. Try again."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard>
      <motion.div variants={faceReveal} initial="initial" animate="animate">
        <AuthHeader
          icon="lock"
          title="Reset your password"
          subtitle="We'll email you a link to choose a new one"
        />

        {sent ? (
          <motion.p variants={fadeUp} className="text-sm text-muted">
            If an account exists for <strong>{email.trim()}</strong>, a reset link
            is on its way. It works for one hour. Check your spam folder too.
          </motion.p>
        ) : (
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
              value={email}
              error={error}
              onChange={(e) => setEmail(e.target.value)}
            />

            <AuthButton loading={loading}>Send reset link</AuthButton>
          </form>
        )}

        <motion.p variants={fadeUp} className="mt-6 text-center text-sm">
          <Link to="/login" className="font-semibold text-brand-600 hover:underline">
            Back to log in
          </Link>
        </motion.p>
      </motion.div>
    </AuthCard>
  );
}

export default ForgotPassword;