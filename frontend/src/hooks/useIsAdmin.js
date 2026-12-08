import { useEffect, useState } from "react";

import { getProfile } from "../api/profile";
import { useAuth } from "../context/AuthContext";

/** `isAdmin` is only ever true after the server confirms it; `ready` means it answered. */
export function useIsAdmin() {
  const { token } = useAuth();
  const [answer, setAnswer] = useState({ token: null, isAdmin: false });

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    getProfile()
      .then((profile) => {
        if (!cancelled) setAnswer({ token, isAdmin: !!profile.is_admin });
      })
      .catch(() => {
        if (!cancelled) setAnswer({ token, isAdmin: false });
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const ready = !!token && answer.token === token;

  return { isAdmin: ready && answer.isAdmin, ready };
}