import { NavLink, Outlet } from "react-router-dom";

import AccountMenu from "../components/AccountMenu";
import Logo from "../components/Logo";

const links = [
  { to: "/browse", label: "Browse" },
  { to: "/marketplace", label: "Market" },
];

/** Gradient backdrop with one big cream card. Used for landing-style pages. */
function PublicLayout() {
  const linkClass = ({ isActive }) =>
    `rounded-full px-4 py-2 text-sm font-semibold transition ${
      isActive ? "bg-brand-50 text-brand-600" : "text-muted hover:text-ink"
    }`;

  return (
    <div className="min-h-screen bg-backdrop p-3 md:p-8">
      <div className="mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-6xl flex-col rounded-[2rem] bg-cream md:min-h-[calc(100vh-4rem)] md:rounded-[2.5rem]">
        <header className="flex items-center justify-between px-6 py-5 md:px-10 lg:px-24 xl:px-16">
          <Logo />

          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} className={linkClass}>
                {l.label}
              </NavLink>
            ))}
          </nav>

          <AccountMenu />
        </header>

        <main className="flex flex-1 flex-col">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default PublicLayout;