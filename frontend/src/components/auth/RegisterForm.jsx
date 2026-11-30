import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

import { faceReveal, fadeUp } from "../../animations/authAnimations";
import { register } from "../../api/auth";

import AuthHeader from "./AuthHeader";
import AuthField from "./AuthField";
import AuthButton from "./AuthButton";
import SwitchButton from "./SwitchButton";

function RegisterForm({ active, onSwitch }) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [confirm, setConfirm] = useState("");

  const [message, setMessage] = useState("");
  const [ok, setOk] = useState(false);
  const [loading, setLoading] = useState(false);

  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function handleSubmit(e) {
    e.preventDefault();

    // client-side only; `confirm` is never sent to the API
    if (form.password !== confirm) {
      setOk(false);
      setMessage("Passwords do not match");
      return;
    }

    setMessage("");
    setLoading(true);

    try {
      await register(form);

      setOk(true);
      setMessage("Registration successful");

      // let the message register, then flip back to login
      timer.current = setTimeout(onSwitch, 1200);
    } catch (error) {
      setOk(false);
      setMessage(error.response?.data?.detail || "Registration failed");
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
        title="Join UoM"
        subtitle="Lost items deserve a way home"
      />

      <form
        onSubmit={handleSubmit}
        style={{ display: "flex", flexDirection: "column", gap: 16 }}
      >
        <AuthField
          label="Name"
          name="name"
          autoComplete="name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />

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
          autoComplete="new-password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />

        <AuthField
          label="Confirm password"
          name="confirm"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />

        <AuthButton loading={loading}>Register</AuthButton>

        <motion.div
          variants={fadeUp}
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "center",
            marginTop: 16,
            columnGap: 12,
            rowGap: 8,
          }}
        >
          <span className="text-gray-400 text-sm">Already registered?</span>

          <SwitchButton
            direction="back"
            label="Back to login"
            onClick={onSwitch}
          />
        </motion.div>

        {message && (
          <motion.p
            role="status"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className={`text-center ${ok ? "text-emerald-400" : "text-red-400"}`}
          >
            {message}
          </motion.p>
        )}
      </form>
    </motion.div>
  );
}

export default RegisterForm;
