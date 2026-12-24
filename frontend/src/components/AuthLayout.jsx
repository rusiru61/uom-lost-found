import { motion } from "framer-motion";

import Logo from "./Logo";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

function AuthLayout({ children }) {
  return (
    <div className="min-h-screen bg-backdrop p-3 md:p-8">
      <div className="mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-6xl flex-col rounded-[2rem] bg-cream md:min-h-[calc(100vh-4rem)] md:rounded-[2.5rem]">
        <header className="flex flex-wrap items-center gap-x-5 gap-y-2 px-6 py-5 md:px-10">
          <Logo />
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition hover:text-ink"
          >
            <ArrowLeft size={16} />
            Back to home
          </Link>
        </header>

        <div className="grid flex-1 items-start gap-10 px-4 pb-10 pt-2 md:px-10 lg:grid-cols-2 lg:gap-16 lg:pt-8">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
            className="hidden lg:block"
          >
            <h1 className="text-6xl font-extrabold leading-[1.12] tracking-tight">
              Lost items deserve{" "}
              <span className="text-brand-gradient">a way home.</span>
            </h1>
            <p className="mt-6 max-w-md text-lg text-muted">
              Report what you lost, find what others found, and help University
              of Moratuwa students get their belongings back.
            </p>
          </motion.div>

          <div className="flex justify-center">{children}</div>
        </div>
      </div>
    </div>
  );
}

export default AuthLayout;