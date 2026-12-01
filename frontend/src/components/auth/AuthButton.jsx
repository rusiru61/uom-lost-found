import { useState } from "react";
import { motion, useMotionTemplate, useMotionValue } from "framer-motion";

import { fadeUp } from "../../animations/authAnimations";

function Spinner() {
  return (
    <motion.span
      aria-label="Please wait"
      animate={{ rotate: 360 }}
      transition={{ duration: 0.7, repeat: Infinity, ease: "linear" }}
      style={{
        display: "block",
        width: 20,
        height: 20,
        borderRadius: "50%",
        border: "2px solid rgba(255,255,255,.35)",
        borderTopColor: "#fff",
      }}
    />
  );
}

/**
 * Solid yellow primary button.
 * Hover: a soft light follows the cursor, the button lifts and its glow
 * grows, and an arrow slides in next to the label.
 */
function AuthButton({ children, loading = false }) {
  const [hot, setHot] = useState(false);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sheen = useMotionTemplate`radial-gradient(150px circle at ${mx}px ${my}px, rgba(255,255,255,.6), rgba(255,255,255,0) 70%)`;

  function onMove(e) {
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(e.clientX - r.left);
    my.set(e.clientY - r.top);
  }

  function onEnter(e) {
    setHot(true);
    // keyboard focus: put the light in the middle
    if (e.type === "focus") {
      const r = e.currentTarget.getBoundingClientRect();
      mx.set(r.width / 2);
      my.set(r.height / 2);
    }
  }

  return (
    <motion.button
      variants={fadeUp}
      type="submit"
      disabled={loading}
      whileHover={loading ? undefined : { y: -2 }}
      whileTap={{ scale: 0.98 }}
      onMouseMove={onMove}
      onMouseEnter={onEnter}
      onMouseLeave={() => setHot(false)}
      onFocus={onEnter}
      onBlur={() => setHot(false)}
      style={{
        position: "relative",
        overflow: "hidden",
        width: "100%",
        boxSizing: "border-box",
        padding: "16px 0",
        borderRadius: 9999,
        border: 0,
        background:
          "linear-gradient(135deg, #7c3aed 0%, #db2777 55%, #f97316 100%)",
        color: "#ffffff",
        fontSize: 16,
        fontWeight: 700,
        cursor: loading ? "wait" : "pointer",
        outline: "none",
        boxShadow: hot
          ? "0 10px 34px rgba(124,58,237,.4)"
          : "0 6px 20px rgba(124,58,237,.2)",
        transition: "box-shadow .25s",
      }}
    >
      {/* cursor-following light */}
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={{ opacity: hot && !loading ? 1 : 0 }}
        transition={{ duration: 0.2 }}
        style={{
          position: "absolute",
          inset: 0,
          background: sheen,
          pointerEvents: "none",
        }}
      />

      <span
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: 24,
        }}
      >
        {loading ? (
          <Spinner />
        ) : (
          <>
            <span>{children}</span>

            {/* arrow slides in; label re-centres as the width opens */}
            <motion.span
              aria-hidden="true"
              initial={false}
              animate={{
                width: hot ? 18 : 0,
                marginLeft: hot ? 8 : 0,
                opacity: hot ? 1 : 0,
              }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              style={{ display: "flex", overflow: "hidden" }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ flexShrink: 0 }}
              >
                <path d="M2.5 8h10.5" />
                <path d="M9 4l4 4-4 4" />
              </svg>
            </motion.span>
          </>
        )}
      </span>
    </motion.button>
  );
}

export default AuthButton;
