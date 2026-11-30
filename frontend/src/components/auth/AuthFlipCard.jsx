import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";

import { FLIP_DURATION, FLIP_EASE } from "../../animations/authAnimations";

// Set to false to disable the mouse-follow tilt.
const TILT = false;
const TILT_DEG = 6;

// Tracks an element's rendered height (also when content changes,
// e.g. an error message appears).
function useHeight() {
  const ref = useRef(null);
  const [height, setHeight] = useState(0);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setHeight(el.offsetHeight);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return [ref, height];
}

/**
 * One face of the card. Faces are absolutely positioned and keep their own
 * natural height, so the card can size itself to whichever face is showing.
 * The inactive face is visibility:hidden (switched at the half-way point of
 * the flip) so it can't be tabbed into or clicked while turned away.
 */
function Face({ active, back = false, innerRef, children }) {
  return (
    <div
      ref={innerRef}
      aria-hidden={!active}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        backfaceVisibility: "hidden",
        WebkitBackfaceVisibility: "hidden",
        transform: back ? "rotateY(180deg)" : undefined,
        visibility: active ? "visible" : "hidden",
        transition: `visibility 0s linear ${FLIP_DURATION * 0.45}s`,
        boxSizing: "border-box",
        overflow: "hidden",
        padding: 32,
        borderRadius: 28,
        border: "1px solid rgba(255,255,255,.14)",
        background: "rgba(255,255,255,.05)",
        boxShadow:
          "0 20px 80px rgba(0,0,0,.55), inset 0 1px 0 rgba(255,255,255,.18)",
      }}
    >
      <div style={{ position: "relative" }}>{children}</div>
    </div>
  );
}

function AuthFlipCard({ mode, front, back }) {
  const isRegister = mode === "register";
  const reduced = useReducedMotion();

  const [frontRef, frontH] = useHeight();
  const [backRef, backH] = useHeight();
  const height = isRegister ? backH : frontH;

  /* ---- flip ---- */
  const rot = useMotionValue(isRegister ? 180 : 0);

  useEffect(() => {
    const controls = animate(rot, isRegister ? 180 : 0, {
      duration: reduced ? 0 : FLIP_DURATION,
      ease: FLIP_EASE,
    });
    return () => controls.stop();
  }, [isRegister, reduced, rot]);

  // card shrinks slightly while edge-on, then settles
  const scale = useTransform(rot, [0, 90, 180], [1, 0.92, 1]);

  /* ---- mouse tilt ---- */
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 120, damping: 18 });
  const sy = useSpring(my, { stiffness: 120, damping: 18 });
  const tiltY = useTransform(sx, [-0.5, 0.5], [-TILT_DEG, TILT_DEG]);
  const tiltX = useTransform(sy, [-0.5, 0.5], [TILT_DEG, -TILT_DEG]);

  const tiltOn = TILT && !reduced;

  function onMove(e) {
    if (!tiltOn) return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  }

  function onLeave() {
    mx.set(0);
    my.set(0);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.55 }}
      style={{ position: "relative", zIndex: 10, width: "100%", maxWidth: 420 }}
    >
      {/* float + perspective owner */}
      <motion.div
        style={{ perspective: 1600 }}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
      >
        {/* tilt */}
        <motion.div
          style={{
            rotateX: tiltOn ? tiltX : 0,
            rotateY: tiltOn ? tiltY : 0,
            transformStyle: "preserve-3d",
          }}
        >
          {/* flip + height follows the active face */}
          <motion.div
            initial={false}
            animate={{ height }}
            transition={{
              duration: reduced ? 0 : FLIP_DURATION,
              ease: FLIP_EASE,
            }}
            style={{
              position: "relative",
              rotateY: rot,
              scale,
              transformStyle: "preserve-3d",
            }}
          >
            <Face active={!isRegister} innerRef={frontRef}>
              {front}
            </Face>
            <Face active={isRegister} back innerRef={backRef}>
              {back}
            </Face>
          </motion.div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

export default AuthFlipCard;
