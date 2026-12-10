import { NavLink, useNavigate } from "react-router-dom";
import { ClipboardList, Home, LogIn, PlusCircle, Search, Shield, Store, User } from "lucide-react";

import { useAuth } from "../context/AuthContext";
import Logo from "./Logo";
import Button from "./ui/Button";
import { useToast } from "./ui/Toast";
import { useIsAdmin } from "../hooks/useIsAdmin";

const links = [
  { to: "/", label: "Home", icon: Home, end: true, hideOnPhone: true },
  { to: "/browse", label: "Browse", icon: Search },
  { to: "/marketplace", label: "Market", icon: Store },
  { to: "/create-item", label: "Post", icon: PlusCircle, authOnly: true },
  { to: "/my-activity", label: "Activity", icon: ClipboardList, authOnly: true },
  { to: "/profile", label: "Profile", icon: User, authOnly: true },
  { to: "/admin", label: "Admin", icon: Shield, adminOnly: true, hideOnPhone: true },
];

function Navbar() {
  const navigate = useNavigate();
  const toast = useToast();
  const { isAuthenticated, logout } = useAuth();
  const { isAdmin } = useIsAdmin();

  const visible = links.filter(
    (l) => (!l.authOnly || isAuthenticated) && (!l.adminOnly || isAdmin)
  );

  function handleLogout() {
    logout();
    navigate("/");
    toast.success("Logged out");
  }

  const desktopLink = ({ isActive }) =>
    `rounded-full px-4 py-2 text-sm font-semibold transition ${
      isActive ? "bg-brand-50 text-brand-600" : "text-muted hover:text-ink"
    }`;

  const tabLink = ({ isActive }) =>
    `flex flex-1 flex-col items-center gap-1 py-2 text-xs font-semibold ${
      isActive ? "text-brand-500" : "text-muted"
    }`;

  return (
    <>
      {/* Top bar: logo on every screen, links from md up */}
      <header className="sticky top-0 z-50 px-4 pt-4">
        <nav className="mx-auto flex max-w-6xl items-center justify-between rounded-full border border-line bg-white/90 px-4 py-2 shadow-soft backdrop-blur md:px-5">
          <Logo />

          <div className="hidden items-center gap-1 md:flex">
            {visible.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={desktopLink}>
                {l.label}
              </NavLink>
            ))}
          </div>

          <div className="hidden items-center gap-2 md:flex">
            {isAuthenticated ? (
              <Button variant="secondary" size="sm" onClick={handleLogout}>
                Log out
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
          </div>
        </nav>
      </header>

      {/* Bottom tab bar: phones only */}
      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-md">
          {visible
            .filter((l) => !l.hideOnPhone)
            .map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={tabLink}>
              <Icon size={22} />
              {label}
            </NavLink>
          ))}

          {!isAuthenticated && (
            <NavLink to="/login" className={tabLink}>
              <LogIn size={22} />
              Log in
            </NavLink>
          )}
        </div>
      </nav>
    </>
  );
}

export default Navbar;
