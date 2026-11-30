import { useCallback, useRef, useState } from "react";
import { useAnimationControls } from "framer-motion";

export const EASE = [0.65, 0, 0.35, 1];

const HIDDEN = "inset(100% 0% 0% 0%)"; // empty, parked at the bottom
const SHOWN = "inset(0% 0% 0% 0%)"; // fully covering
const GONE = "inset(0% 0% 100% 0%)"; // empty, parked at the top

/**
 * Bottom-to-top wipe.
 *  enter(): jumps to HIDDEN, then reveals upward  -> fill rises
 *  leave(): collapses toward the top              -> fill drains out the top
 * Put the returned `controls` on a motion element that has
 * initial={{ clipPath: "inset(100% 0% 0% 0%)" }}.
 */
export function useWipe(duration = 0.5) {
  const controls = useAnimationControls();
  const [active, setActive] = useState(false);
  const on = useRef(false);

  const enter = useCallback(() => {
    if (on.current) return;
    on.current = true;
    setActive(true);
    controls.stop();
    controls.set({ clipPath: HIDDEN });
    controls.start({ clipPath: SHOWN, transition: { duration, ease: EASE } });
  }, [controls, duration]);

  const leave = useCallback(() => {
    if (!on.current) return;
    on.current = false;
    setActive(false);
    controls.stop();
    controls.start({ clipPath: GONE, transition: { duration, ease: EASE } });
  }, [controls, duration]);

  return { controls, active, enter, leave };
}

export const WIPE_INITIAL = { clipPath: HIDDEN };
