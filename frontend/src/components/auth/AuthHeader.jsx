import { motion } from "framer-motion";

import { fadeUp } from "../../animations/authAnimations";

const icons = {
  lock: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-4 3.6-6 8-6s8 2 8 6" />
    </>
  ),
};

function AuthHeader({ icon, title, subtitle }) {
  return (
    <motion.div variants={fadeUp} style={{ marginBottom: 28 }}>
      <div
        style={{
          width: 52,
          height: 52,
          marginBottom: 18,
          display: "grid",
          placeItems: "center",
          borderRadius: "50%",
          border: "1px solid rgba(124,58,237,.25)",
          background: "#f5f0ff",
          color: "#7c3aed",
        }}
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {icons[icon]}
        </svg>
      </div>

      <h2
        style={{
          margin: "0 0 6px",
          color: "#0f0f14",
          fontSize: 32,
          lineHeight: "38px",
          fontWeight: 800,
          letterSpacing: "-0.02em",
        }}
      >
        {title}
      </h2>
      <p style={{ margin: 0, color: "#6b6672" }}>{subtitle}</p>
    </motion.div>
  );
}

export default AuthHeader;