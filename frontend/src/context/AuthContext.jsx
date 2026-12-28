import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { logoutSession } from "../api/auth";
import {
  TOKEN_KEYS,
  clearTokens,
  getAccessToken,
  getRefreshToken,
  isExpired,
  parseToken,
  saveTokens,
} from "../lib/tokens";
import { forgetThisDevice } from "../lib/push";

const AuthContext = createContext(null);

/** The access token if there is a usable login, otherwise null. */
function readSession() {
  const access = getAccessToken();
  if (!access) return null;

  // An expired access token is fine while a refresh token can replace it
  if (isExpired(access) && !getRefreshToken()) {
    clearTokens();
    return null;
  }

  return access;
}

export function AuthProvider({ children }) {
  // Read at startup so a refresh doesn't look logged-out for one render
  const [token, setToken] = useState(readSession);

  const login = useCallback((accessToken, refreshToken = null) => {
    saveTokens(accessToken, refreshToken);
    setToken(accessToken);
  }, []);

  const logout = useCallback(() => {
    const accessToken = getAccessToken();
    const refreshToken = getRefreshToken();
    clearTokens();
    setToken(null);

    // Tell the server too, so the refresh token can't be used again. A failure doesn't matter.
    logoutSession(refreshToken).catch(() => {});

    // This device stops getting the old account's notifications
    forgetThisDevice(accessToken).catch(() => {});
  }, []);

  useEffect(() => {
    const sync = () => setToken(readSession());
    const expired = () => setToken(null);

    // Another tab logged in, out, or renewed the login
    function onStorage(e) {
      if (e.key === null || TOKEN_KEYS.includes(e.key)) sync();
    }

    window.addEventListener("auth-changed", sync);
    window.addEventListener("auth-expired", expired);
    window.addEventListener("storage", onStorage);

    return () => {
      window.removeEventListener("auth-changed", sync);
      window.removeEventListener("auth-expired", expired);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const value = useMemo(
    () => ({
      token,
      userId: parseToken(token)?.sub ?? null,
      login,
      logout,
      isAuthenticated: !!token,
    }),
    [token, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Provider and hook live together on purpose; only dev hot-reload is affected.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}