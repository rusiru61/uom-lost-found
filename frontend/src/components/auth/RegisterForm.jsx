import { useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";

import { faceReveal, fadeUp } from "../../animations/authAnimations";
import { register } from "../../api/auth";
import { getErrorMessage } from "../../lib/errors";
import {
  REQUIRE_UNI_EMAIL,
  validateEmail,
  validatePassword,
} from "../../lib/validation";
import { useToast } from "../ui/Toast";

import AuthHeader from "./AuthHeader";
import AuthField from "./AuthField";
import AuthButton from "./AuthButton";
import SwitchButton from "./SwitchButton";

const EMPTY = { name: "", email: "", password: "" };

function RegisterForm({ active, onSwitch }) {
  const toast = useToast();

  const [form, setForm] = useState(EMPTY);
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");

    // client-side only; `confirm` is never sent to the API
    const next = {
      name: form.name.trim() ? "" : "Enter your name.",
      email: validateEmail(form.email),
      password: validatePassword(form.password),
      confirm: form.password === confirm ? "" : "Passwords do not match.",
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    setLoading(true);
    try {
      const result = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });

      toast.success(
        result.verification_required
          ? "Account created. Check your email (and spam folder) to verify it."
          : "Account created. Log in to continue."
      );
      setForm(EMPTY);
      setConfirm("");
      onSwitch();
    } catch (err) {
      setMessage(getErrorMessage(err, "Registration failed. Try again."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.div
      variants={faceReveal}
      initial="initial"
      animate={active ? "animate" : "initial"}
    >
      <AuthHeader
        icon="user"
        title="Join UoM Lost&Found"
        subtitle="Lost items deserve a way home"
      />

      <form
        onSubmit={handleSubmit}
        noValidate
        style={{ display: "flex", flexDirection: "column", gap: 16 }}
      >
        <AuthField
          label="Name"
          name="name"
          autoComplete="name"
          value={form.name}
          error={errors.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />

        <AuthField
          label={REQUIRE_UNI_EMAIL ? "University email" : "Email"}
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          error={errors.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />

        <AuthField
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          value={form.password}
          error={errors.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />

        <AuthField
          label="Confirm password"
          name="confirm"
          type="password"
          autoComplete="new-password"
          value={confirm}
          error={errors.confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />

        <AuthButton loading={loading}>Create account</AuthButton>

        <p className="text-center text-xs text-muted">
          <Link to="/privacy" className="underline">
            What we store about you
          </Link>
        </p>

        {message && (
          <motion.p
            role="alert"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center text-sm font-semibold text-lost"
          >
            {message}
          </motion.p>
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
          <span className="text-sm text-muted">Already registered?</span>

          <SwitchButton
            direction="back"
            label="Back to login"
            onClick={onSwitch}
          />
        </motion.div>
      </form>
    </motion.div>
  );
}

export default RegisterForm;