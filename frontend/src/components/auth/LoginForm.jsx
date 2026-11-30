import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

import { faceReveal, fadeUp } from "../../animations/authAnimations";
import { login as loginRequest } from "../../api/auth";
import { useAuth } from "../../context/AuthContext";

import AuthHeader from "./AuthHeader";
import AuthField from "./AuthField";
import AuthButton from "./AuthButton";
import SwitchButton from "./SwitchButton";

function LoginForm({ active, onSwitch }) {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await loginRequest(form);
      login(data.access_token);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.detail || "Login failed");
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
        icon="lock"
        title="Welcome Back"
        subtitle="Sign in to continue your journey"
      />

      <form
        onSubmit={handleSubmit}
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

        <AuthButton loading={loading}>Login</AuthButton>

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
          <span className="text-gray-400 text-sm">
            Don't have an account?
          </span>

          <SwitchButton
            direction="forward"
            label="Create an account"
            onClick={onSwitch}
          />
        </motion.div>

        {error && (
          <motion.p
            role="alert"
            initial={{ opacity: 0, x: 0 }}
            animate={{ opacity: 1, x: [0, -8, 8, -6, 6, 0] }}
            transition={{ duration: 0.4 }}
            className="text-red-400 text-center"
          >
            {error}
          </motion.p>
        )}
      </form>
    </motion.div>
  );
}

export default LoginForm;
