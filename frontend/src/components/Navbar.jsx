import { NavLink } from "react-router-dom";
import {
  ClipboardList,
  Home,
  LogIn,
  MessageCircle,
  PlusCircle,
  Search,
  Store,
  User,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { useUnreadMessages } from "../hooks/useUnreadMessages";
import AccountMenu from "./AccountMenu";
import Logo from "./Logo";

const links = [
  { to: "/", label: "Home", icon: Home, end: true, hideOnPhone: true },
  { to: "/browse", label: "Browse", icon: Search },
  { to: "/marketplace", label: "Market", icon: Store },
  { to: "/create-item", label: "Post", icon: PlusCircle, authOnly: true },
  { to: "/my-activity", label: "Activity", icon: ClipboardList, authOnly: true, inMenu: true },
  { to: "/profile", label: "Profile", icon: User, authOnly: true, inMenu: true },
];

function Navbar() {
  const { isAuthenticated } = useAuth();
  const unread = useUnreadMessages();

  const visible = links.filter((l) => !l.authOnly || isAuthenticated);
  const desktopLinks = visible.filter((l) => !l.inMenu);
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

  return (
    <>
      {/* Top bar. The extra side padding on wide screens leaves room for the menu to open sideways. */}
      <header className="sticky top-0 z-50 px-4 pt-4">
        <nav className="mx-auto flex max-w-6xl items-center justify-between rounded-full border border-line bg-white/90 px-4 py-2 shadow-soft backdrop-blur md:px-5 lg:px-28 xl:px-16">
          <Logo />

          <div className="hidden items-center gap-1 md:flex">
            {desktopLinks.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={desktopLink}>
                {l.label}
              </NavLink>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {isAuthenticated && (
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
            )}

            <AccountMenu />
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