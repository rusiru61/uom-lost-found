import { useState } from "react";
import { motion } from "framer-motion";

const EASE = [0.22, 1, 0.36, 1];

function Arrow({ dir }) {
  const fwd = dir === "forward";
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ display: "block" }}
    >
      {fwd ? (
        <>
          <path d="M2.5 8h10.5" />
          <path d="M9 4l4 4-4 4" />
        </>
      ) : (
        <>
          <path d="M13.5 8H3" />
          <path d="M7 4L3 8l4 4" />
        </>
      )}
    </svg>
  );
}

/**
 * Text link that flips the card.
 *  forward: "Sign up →"    back: "← Sign in"
 * Hover: text brightens, an underline draws in from the left (and leaves
 * through the right on mouse-out), and the arrow glides in its direction.
 */
function SwitchButton({ onClick, direction = "forward", label }) {
  const forward = direction === "forward";
  const [hot, setHot] = useState(false);

  const arrow = (
    <motion.span
      animate={{ x: hot ? (forward ? 4 : -4) : 0 }}
      transition={{ duration: 0.25, ease: EASE }}
      style={{ display: "grid", placeItems: "center" }}
    >
      <Arrow dir={direction} />
    </motion.span>
  );

  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-label={label}
      whileTap={{ scale: 0.95 }}
      onMouseEnter={() => setHot(true)}
      onMouseLeave={() => setHot(false)}
      onFocus={() => setHot(true)}
      onBlur={() => setHot(false)}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        padding: "4px 2px",
        border: 0,
        background: "transparent",
        color: hot ? "#0f0f14" : "#7c3aed",
        fontSize: 14,
        fontWeight: 600,
        lineHeight: "20px",
        cursor: "pointer",
        outline: "none",
        transition: "color .2s",
      }}
    >
      {!forward && arrow}

      <span style={{ position: "relative" }}>
        {forward ? "Register" : "Log in"}
        <motion.span
          aria-hidden="true"
          initial={false}
          animate={{ scaleX: hot ? 1 : 0, originX: hot ? 0 : 1 }}
          transition={{
            scaleX: { duration: 0.25, ease: EASE },
            originX: { duration: 0 },
          }}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: -3,
            height: 2,
            borderRadius: 2,
            background: "#7c3aed",
          }}
        />
      </span>

      {forward && arrow}
    </motion.button>
  );
}

export default SwitchButton;
