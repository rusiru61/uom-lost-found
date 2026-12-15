import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

import { getUnreadCount } from "../api/conversations";
import { useAuth } from "../context/AuthContext";

/** How many conversations have messages you haven't read. 0 when logged out. */
export function useUnreadMessages() {
  const { token } = useAuth();
  const { pathname } = useLocation();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    function refresh() {
      getUnreadCount()
        .then((n) => {
          if (!cancelled) setCount(n);
        })
        .catch(() => {});
    }

    refresh();
    window.addEventListener("chat-read", refresh);

    return () => {
      cancelled = true;
      window.removeEventListener("chat-read", refresh);
    };
  }, [token, pathname]);

  return token ? count : 0;
}