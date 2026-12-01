import { useId, useState } from "react";
import { motion } from "framer-motion";

import { fadeUp } from "../../animations/authAnimations";

const PURPLE = "#7c3aed";
const LINE = "#ece4e0";
const MUTED = "#6b6672";
const DANGER = "#e11d48";

function Eye({ off }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
      {off && <path d="M4 4l16 16" />}
    </svg>
  );
}

/**
 * Floating-label input.
 *  - label lifts into the top edge on focus or when filled
 *  - accent bar grows from the centre of the top border on focus
 *  - eye toggle for password fields
 *  - optional `error` text with a red border
 */
function AuthField({
  label,
  type = "text",
  value,
  onChange,
  name,
  autoComplete,
  error = "",
  required = true,
}) {
  const id = useId();
  const [show, setShow] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [eyeHot, setEyeHot] = useState(false);

  const isPassword = type === "password";
  const inputType = isPassword && show ? "text" : type;
  const floated = focused || value !== "";

  const borderColor = error
    ? DANGER
    : focused
    ? PURPLE
    : hovered
    ? "#cfc5c0"
    : LINE;

  return (
    <motion.div variants={fadeUp}>
      {/* hide the browser's own reveal / clear buttons (we draw our own) */}
      <style>{`
        .auth-input::-ms-reveal,
        .auth-input::-ms-clear { display: none; }
        .auth-input::-webkit-credentials-auto-fill-button {
          visibility: hidden;
          pointer-events: none;
          position: absolute;
          right: 0;
        }
      `}</style>

      <div style={{ position: "relative" }}>
        <input
          className="auth-input"
          id={id}
          name={name}
          type={inputType}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          required={required}
          aria-invalid={!!error}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          style={{
            display: "block",
            width: "100%",
            boxSizing: "border-box",
            padding: `24px ${isPassword ? 48 : 16}px 8px 16px`,
            borderRadius: 16,
            border: `1px solid ${borderColor}`,
            background: "#ffffff",
            boxShadow: focused
              ? `0 0 0 4px ${error ? "rgba(225,29,72,.1)" : "rgba(124,58,237,.12)"}`
              : "none",
            color: "#0f0f14",
            fontSize: 16,
            lineHeight: "24px",
            outline: "none",
            transition: "border-color .3s, box-shadow .3s",
          }}
        />

        <label
          htmlFor={id}
          style={{
            position: "absolute",
            left: 16,
            top: floated ? 8 : "50%",
            transform: floated ? "translateY(0)" : "translateY(-50%)",
            fontSize: floated ? 11 : 16,
            lineHeight: floated ? "14px" : "24px",
            color: error ? DANGER : focused ? PURPLE : MUTED,
            pointerEvents: "none",
            transition: "all .3s",
          }}
        >
          {label}
        </label>

        <span
          aria-hidden="true"
          style={{
            position: "absolute",
            top: 0,
            left: "50%",
            height: 2,
            width: focused ? "40%" : 0,
            transform: "translateX(-50%)",
            borderRadius: 9999,
            background: error ? DANGER : PURPLE,
            pointerEvents: "none",
            transition: "width .5s",
          }}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            onMouseEnter={() => setEyeHot(true)}
            onMouseLeave={() => setEyeHot(false)}
            aria-label={show ? "Hide password" : "Show password"}
            style={{
              position: "absolute",
              right: 12,
              top: "50%",
              transform: "translateY(-50%)",
              padding: 4,
              border: 0,
              background: "transparent",
              cursor: "pointer",
              color: eyeHot || show ? PURPLE : MUTED,
              transition: "color .3s",
              display: "grid",
              placeItems: "center",
            }}
          >
            <Eye off={show} />
          </button>
        )}
      </div>

      {error && (
        <p
          role="alert"
          style={{
            margin: "6px 4px 0",
            fontSize: 12,
            fontWeight: 600,
            color: DANGER,
          }}
        >
          {error}
        </p>
      )}
    </motion.div>
  );
}

export default AuthField;