export const pageReveal = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

export const fadeUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
};

export const cardReveal = {
  initial: { opacity: 0, y: 40, scale: 0.92, filter: "blur(20px)" },
  animate: { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" },
  transition: { duration: 0.7 },
};

/* ---------- flip card ---------- */

export const FLIP_DURATION = 0.9; // seconds
export const FLIP_EASE = [0.76, 0, 0.24, 1];

// Applied to a face's content wrapper. Children (fadeUp) stagger in
// once the card is roughly halfway through the flip.
export const faceReveal = {
  initial: { opacity: 0 },
  animate: {
    opacity: 1,
    transition: {
      delayChildren: FLIP_DURATION * 0.45,
      staggerChildren: 0.07,
    },
  },
};
