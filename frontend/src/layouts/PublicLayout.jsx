import { Outlet } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import Logo from "../components/Logo";
import Button from "../components/ui/Button";

/** Gradient backdrop with one big cream card. Used for landing-style pages. */
function PublicLayout() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-backdrop p-3 md:p-8">
      <div className="mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-6xl flex-col rounded-[2rem] bg-cream md:min-h-[calc(100vh-4rem)] md:rounded-[2.5rem]">
        <header className="flex items-center justify-between px-6 py-5 md:px-10">
          <Logo />

          <nav className="flex items-center gap-2">
            {isAuthenticated ? (
              <Button to="/browse" size="sm">
                Browse items
              </Button>
            ) : (
              <>
                <Button to="/login" variant="ghost" size="sm">
                  Log in
                </Button>
                <Button to="/register" size="sm">
                  Register
                </Button>
              </>
            )}
          </nav>
        </header>

        <main className="flex flex-1 flex-col">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default PublicLayout;
