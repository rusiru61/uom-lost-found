import { Outlet } from "react-router-dom";

import Navbar from "../components/Navbar";

/** App shell: floating navbar, phone tab bar, padded content area. */
function MainLayout() {
  return (
    <div className="min-h-screen bg-cream">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 md:px-8 md:pb-16 md:pt-10">
        <Outlet />
      </main>
    </div>
  );
}

export default MainLayout;
