import { Outlet } from "react-router-dom";

import Navbar from "../components/Navbar";

/** Gradient backdrop with one big cream card, under the same navigation as every other page. */
function PublicLayout() {
  return (
    <div className="min-h-screen bg-backdrop pb-24 md:pb-8">
      <Navbar />

      <div className="p-3 pt-4 md:px-8 md:pt-6">
        <div className="mx-auto flex min-h-[calc(100vh-9rem)] max-w-6xl flex-col rounded-[2rem] bg-cream md:rounded-[2.5rem]">
          <main className="flex flex-1 flex-col">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}

export default PublicLayout;