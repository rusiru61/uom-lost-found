import { motion } from "framer-motion";

/**
 * Background, glows and the LEFT column are unchanged from your version.
 * The right column now just hosts whatever you pass as children
 * (the flip card).
 */
function AuthLayout({ children }) {
  return (
    <div
      className="
        min-h-screen
        bg-[#060816]
        relative
        overflow-hidden
        flex
        items-center
        justify-center
        px-8
      "
    >
      {/* subtle dot grid: depth without any light source */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          backgroundImage:
            "radial-gradient(rgba(255,255,255,.09) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
          WebkitMaskImage:
            "radial-gradient(ellipse at center, #000 25%, transparent 75%)",
          maskImage:
            "radial-gradient(ellipse at center, #000 25%, transparent 75%)",
        }}
      />

      <motion.div
        animate={{ y: [-25, 25, -25], x: [-15, 10, -15] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
        className="
          absolute
          top-[-120px]
          left-[-120px]
          w-[420px]
          h-[420px]
          rounded-full
          bg-yellow-300/10
          blur-[140px]
          pointer-events-none
        "
      />

      <motion.div
        animate={{ y: [25, -25, 25] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        className="
          absolute
          top-[10%]
          right-[-180px]
          w-[500px]
          h-[500px]
          rounded-full
          bg-blue-500/10
          blur-[160px]
          pointer-events-none
        "
      />

      <motion.div
        animate={{ y: [-15, 15, -15] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        className="
          absolute
          bottom-[-180px]
          right-[10%]
          w-[300px]
          h-[300px]
          rounded-full
          bg-yellow-300/10
          blur-[130px]
          pointer-events-none
        "
      />

      <div
        className="
          max-w-7xl
          w-full
          grid
          lg:grid-cols-2
          gap-20
          items-center
        "
      >
        {/* LEFT */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
        >
          <p
            className="
              text-yellow-300
              uppercase
              tracking-[0.35em]
              text-xs
              mb-6
            "
          >
            UOM LOST & FOUND
          </p>

          <h1
            className="
              text-white
              text-6xl
              lg:text-7xl
              font-bold
              leading-tight
              tracking-tight
            "
          >
            Lost in the{" "}
            <span className="italic text-yellow-300">dark</span>.
            <br />
            Found in the{" "}
            <span className="italic text-yellow-300">light</span>.
          </h1>

          <p
            className="
              mt-8
              text-gray-400
              text-lg
              max-w-lg
            "
          >
            Report lost items, discover found belongings and help University
            of Moratuwa students reconnect with what matters.
          </p>
        </motion.div>

        {/* RIGHT */}
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
          className="flex justify-center"
        >
          <div className="relative w-full flex justify-center">
            {children}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default AuthLayout;
