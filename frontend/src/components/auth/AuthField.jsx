import { useId, useState } from "react";
import { motion } from "framer-motion";

import { fadeUp } from "../../animations/authAnimations";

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

const YELLOW = "#fde047";

/**
 * Floating-label input. Layout + focus effects are inline/state driven
 * (no dependency on utility classes):
 *  - label lifts into the top edge on focus or when filled
 *  - accent bar grows from the centre of the top border on focus
 *  - eye toggle for password fields
 */
function AuthField({
  label,
  type = "text",
  value,
  onChange,
  name,
  autoComplete,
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

  return (
    <motion.div variants={fadeUp} style={{ position: "relative" }}>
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
      <input
        className="auth-input"
        id={id}
        name={name}
        type={inputType}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        required={required}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{
          display: "block",
          width: "100%",
          boxSizing: "border-box",
          padding: `24px ${isPassword ? 48 : 16}px 8px 16px`,
          borderRadius: 12,
          border: `1px solid ${
            focused
              ? "rgba(253,224,71,.6)"
              : hovered
              ? "rgba(255,255,255,.28)"
              : "rgba(255,255,255,.16)"
          }`,
          background: "rgba(0,0,0,.2)",
          boxShadow: focused ? "0 0 0 4px rgba(253,224,71,.1)" : "none",
          color: "#fff",
          fontSize: 16,
          lineHeight: "24px",
          outline: "none",
          transition: "border-color .3s, box-shadow .3s",
        }}
      />

      {/* floating label */}
      <label
        htmlFor={id}
        style={{
          position: "absolute",
          left: 16,
          top: floated ? 8 : "50%",
          transform: floated ? "translateY(0)" : "translateY(-50%)",
          fontSize: floated ? 11 : 16,
          lineHeight: floated ? "14px" : "24px",
          color: focused ? YELLOW : "#6b7280",
          pointerEvents: "none",
          transition: "all .3s",
        }}
      >
        {label}
      </label>

      {/* accent bar on the top edge */}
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
          background: YELLOW,
          boxShadow: "0 0 12px rgba(253,224,71,.8)",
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
            color: eyeHot || show ? YELLOW : "#6b7280",
            transition: "color .3s",
            display: "grid",
            placeItems: "center",
          }}
        >
          <Eye off={show} />
        </button>
      )}
    </motion.div>
  );
}

export default AuthField;
