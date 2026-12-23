import { useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ClipboardList,
  LogIn,
  LogOut,
  Shield,
  User,
  UserPlus,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { useIsAdmin } from "../hooks/useIsAdmin";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { useToast } from "./ui/Toast";

const CLOSE_DELAY_MS = 160;
const spring = "transition duration-500 ease-spring";

const pill =
  "flex h-10 items-center gap-2 whitespace-nowrap rounded-full border border-line bg-white px-4 text-sm font-semibold text-ink shadow-soft transition hover:bg-brand-50 hover:text-brand-600";

function MenuItem({ item, open, onSelect }) {
  const Icon = item.icon;
  const content = (
    <>
      <Icon size={16} />
      {item.label}
    </>
  );

  // Hidden buttons must not be reachable with the Tab key
  if (item.to) {
    return (
      <Link to={item.to} tabIndex={open ? 0 : -1} className={pill} onClick={onSelect}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      tabIndex={open ? 0 : -1}
      className={pill}
      onClick={() => {
        onSelect();
        item.run();
      }}
    >
      {content}
    </button>
  );
}

/** Wide screens: buttons slide out to both sides of the icon, with a row below. */
function Spread({ items, open, onSelect }) {
  const left = items.find((i) => i.slot === "left");
  const right = items.find((i) => i.slot === "right");
  const below = items.filter((i) => i.slot === "below");
  const idle = open ? "" : "pointer-events-none";

  return (
    <>
      {left && (
        <div className={`absolute right-full top-0 pr-2 ${idle}`} aria-hidden={!open}>
          <div
            className={`origin-right ${spring} ${
              open ? "translate-x-0 scale-100 opacity-100" : "translate-x-10 scale-50 opacity-0"
            }`}
          >
            <MenuItem item={left} open={open} onSelect={onSelect} />
          </div>
        </div>
      )}

      {right && (
        <div className={`absolute left-full top-0 pl-2 ${idle}`} aria-hidden={!open}>
          <div
            className={`origin-left ${spring} ${
              open ? "translate-x-0 scale-100 opacity-100" : "-translate-x-10 scale-50 opacity-0"
            }`}
          >
            <MenuItem item={right} open={open} onSelect={onSelect} />
          </div>
        </div>
      )}

      {below.length > 0 && (
        <div
          className={`absolute left-1/2 top-full -translate-x-1/2 pt-2 ${idle}`}
          aria-hidden={!open}
        >
          <div
            className={`flex origin-top gap-2 ${spring} ${
              open
                ? "translate-y-0 scale-100 opacity-100 delay-100"
                : "-translate-y-4 scale-75 opacity-0"
            }`}
          >
            {below.map((item) => (
              <MenuItem key={item.key} item={item} open={open} onSelect={onSelect} />
            ))}
          </div>
        </div>
      )}
    </>
  );
}

/** Small screens: one column that drops down under the icon, one button after another. */
function Dropdown({ items, open, onSelect }) {
  return (
    <div
      className={`absolute right-0 top-full pt-2 ${open ? "" : "pointer-events-none"}`}
      aria-hidden={!open}
    >
      <div className="flex flex-col items-end gap-2">
        {items.map((item, index) => (
          <div
            key={item.key}
            className={`origin-top-right ${spring} ${
              open ? "translate-y-0 scale-100 opacity-100" : "-translate-y-3 scale-75 opacity-0"
            }`}
            style={{ transitionDelay: open ? `${index * 60}ms` : "0ms" }}
          >
            <MenuItem item={item} open={open} onSelect={onSelect} />
          </div>
        ))}
      </div>
    </div>
  );
}

function AccountMenu() {
  const { isAuthenticated, logout } = useAuth();
  const { isAdmin } = useIsAdmin();
  const navigate = useNavigate();
  const toast = useToast();
  const wide = useMediaQuery("(min-width: 1024px)");

  const menuId = useId();
  const wrapperRef = useRef(null);
  const buttonRef = useRef(null);
  const closeTimer = useRef(null);
  const lastPointer = useRef(null);

  const [open, setOpen] = useState(false);

  useEffect(() => {
    // The timer id is meant to be read when the component goes away
     
    return () => clearTimeout(closeTimer.current);
  }, []);

  // Tapping or clicking anywhere else closes the menu
  useEffect(() => {
    if (!open) return;

    function onPointerDown(event) {
      if (!wrapperRef.current?.contains(event.target)) setOpen(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function openNow() {
    clearTimeout(closeTimer.current);
    setOpen(true);
  }

  // A short delay lets the mouse cross the gaps between the icon and the buttons
  function closeSoon() {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpen(false), CLOSE_DELAY_MS);
  }

  function closeNow() {
    clearTimeout(closeTimer.current);
    setOpen(false);
  }

  function handleLogout() {
    logout();
    navigate("/");
    toast.success("Logged out");
  }

  const items = isAuthenticated
    ? [
        { key: "profile", label: "Profile", icon: User, to: "/profile", slot: "left" },
        {
          key: "activity",
          label: "Activity",
          icon: ClipboardList,
          to: "/my-activity",
          slot: "right",
        },
        ...(isAdmin
          ? [{ key: "admin", label: "Admin", icon: Shield, to: "/admin", slot: "below" }]
          : []),
        { key: "logout", label: "Log out", icon: LogOut, run: handleLogout, slot: "below" },
      ]
    : [
        { key: "login", label: "Log in", icon: LogIn, to: "/login", slot: "left" },
        { key: "register", label: "Register", icon: UserPlus, to: "/register", slot: "right" },
      ];

  return (
    <div
      ref={wrapperRef}
      className="relative z-30 h-10 w-10 shrink-0"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") openNow();
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") closeSoon();
      }}
      onBlur={(event) => {
        if (!wrapperRef.current?.contains(event.relatedTarget)) closeNow();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          closeNow();
          buttonRef.current?.focus();
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-label={isAuthenticated ? "Account menu" : "Log in or register"}
        aria-expanded={open}
        aria-controls={menuId}
        onPointerDown={(event) => {
          lastPointer.current = event.pointerType;
        }}
        onClick={() => {
          const wasMouse = lastPointer.current === "mouse";
          lastPointer.current = null;

          // A mouse already opened the menu by hovering, so its click mustn't close it again
          if (wasMouse && open) return;
          setOpen((current) => (wasMouse ? true : !current));
        }}
        className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full bg-brand-gradient text-white shadow-soft transition duration-300 ${
          open ? "ring-4 ring-brand-500/20" : ""
        }`}
      >
        <span
          className={`flex transition duration-700 ease-spring ${
            open ? "rotate-[360deg]" : "rotate-0"
          }`}
        >
          <User size={20} />
        </span>
      </button>

      <div id={menuId} className="contents">
        {wide ? (
          <Spread items={items} open={open} onSelect={closeNow} />
        ) : (
          <Dropdown items={items} open={open} onSelect={closeNow} />
        )}
      </div>
    </div>
  );
}

export default AccountMenu;