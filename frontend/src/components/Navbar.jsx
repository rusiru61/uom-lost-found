import { NavLink } from "react-router-dom";
import {
  ClipboardList,
  Home,
  LogIn,
  MessageCircle,
  PlusCircle,
  Search,
  Shield,
  Store,
  User,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { useIsAdmin } from "../hooks/useIsAdmin";
import { useUnreadMessages } from "../hooks/useUnreadMessages";
import Logo from "./Logo";
import Button from "./ui/Button";

const links = [
  { to: "/", label: "Home", icon: Home, end: true, hideOnPhone: true },
  { to: "/browse", label: "Browse", icon: Search },
  { to: "/marketplace", label: "Market", icon: Store },
  { to: "/create-item", label: "Post", icon: PlusCircle, authOnly: true },
  { to: "/my-activity", label: "Activity", icon: ClipboardList, authOnly: true },
  // Phones get Profile as a tab; wider screens have the round icon in the corner
  { to: "/profile", label: "Profile", icon: User, authOnly: true, phoneOnly: true },
  { to: "/admin", label: "Admin", icon: Shield, adminOnly: true, hideOnPhone: true },
];

function Navbar() {
  const { isAuthenticated } = useAuth();
  const { isAdmin } = useIsAdmin();
  const unread = useUnreadMessages();

  const visible = links.filter(
    (l) => (!l.authOnly || isAuthenticated) && (!l.adminOnly || isAdmin)
  );
  const topLinks = visible.filter((l) => !l.phoneOnly);
  const phoneTabs = visible.filter((l) => !l.hideOnPhone);

  const desktopLink = ({ isActive }) =>
    `rounded-full px-4 py-2 text-sm font-semibold transition ${
      isActive ? "bg-brand-50 text-brand-600" : "text-muted hover:text-ink"
    }`;

  const tabLink = ({ isActive }) =>
    `flex flex-1 flex-col items-center gap-1 py-2 text-xs font-semibold ${
      isActive ? "text-brand-500" : "text-muted"
    }`;

  const messagesLink = ({ isActive }) =>
    `relative flex h-10 w-10 items-center justify-center rounded-full transition ${
      isActive ? "bg-brand-50 text-brand-600" : "text-muted hover:text-ink"
    }`;

  const profileLink = ({ isActive }) =>
    `flex h-10 w-10 items-center justify-center rounded-full bg-brand-gradient text-white shadow-soft transition hover:brightness-110 ${
      isActive ? "ring-4 ring-brand-500/20" : ""
    }`;

  return (
    <>
      {/* Top bar: logo on every screen, links from md up */}
      <header className="sticky top-0 z-50 px-4 pt-4">
        <nav className="mx-auto flex max-w-6xl items-center justify-between rounded-full border border-line bg-white/90 px-4 py-2 shadow-soft backdrop-blur md:px-5">
          <Logo />

          <div className="hidden items-center gap-1 md:flex">
            {topLinks.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={desktopLink}>
                {l.label}
              </NavLink>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <>
                <NavLink
                  to="/messages"
                  aria-label={unread > 0 ? `Messages (${unread} unread)` : "Messages"}
                  className={messagesLink}
                >
                  <MessageCircle size={20} />
                  {unread > 0 && (
                    <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-lost ring-2 ring-white" />
                  )}
                </NavLink>

                <NavLink to="/profile" aria-label="Your profile" className={profileLink}>
                  <User size={20} />
                </NavLink>
              </>
            ) : (
              <>
                <Button to="/login" variant="ghost" size="sm">
                  Log in
                </Button>
                <span className="hidden sm:inline-flex">
                  <Button to="/register" size="sm">
                    Register
                  </Button>
                </span>
              </>
            )}
          </div>
        </nav>
      </header>

      {/* Bottom tab bar: phones only */}
      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-md">
          {phoneTabs.map(({ to, label, icon: Icon, end }) => (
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