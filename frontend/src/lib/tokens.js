const ACCESS_KEY = "access_token";
const REFRESH_KEY = "refresh_token";

export const TOKEN_KEYS = [ACCESS_KEY, REFRESH_KEY];

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export const getAccessToken = () => read(ACCESS_KEY);
export const getRefreshToken = () => read(REFRESH_KEY);

export function saveTokens(accessToken, refreshToken = null) {
  localStorage.setItem(ACCESS_KEY, accessToken);
  if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

/** Reads the (unverified) payload of a JWT. The server does the real check. */
export function parseToken(token) {
  if (!token) return null;

  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(part));
  } catch {
    return null;
  }
}

export function isExpired(token) {
  const payload = parseToken(token);
  if (!payload) return true;
  return !!payload.exp && payload.exp * 1000 < Date.now();
}