import axios from "axios";

import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  saveTokens,
} from "../lib/tokens";

export const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: API_BASE,
});

api.interceptors.request.use((config) => {
  const token = getAccessToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

/**
 * Free hosts put idle servers to sleep. A sleeping server answers with a page that
 * has no CORS headers, so the browser usually reports a plain network error (no
 * response at all). Some hosts answer 502, 503 or 504 instead.
 */
export function looksLikeSleepingServer(error) {
  if (axios.isCancel(error)) return false;

  if (!error.response) {
    // If the visitor's own connection is down, the server isn't to blame
    return typeof navigator === "undefined" || navigator.onLine !== false;
  }

  return [502, 503, 504].includes(error.response.status);
}

async function requestNewTokens() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) throw new Error("No refresh token");

  try {
    const { data } = await axios.post(
      `${API_BASE}/auth/refresh`,
      { refresh_token: refreshToken },
      { timeout: 15000 }
    );

    saveTokens(data.access_token, data.refresh_token);
    window.dispatchEvent(new Event("auth-changed"));
    return data.access_token;
  } catch (error) {
    // Only a clear "no" ends the login. A bad connection must not log anyone out.
    if (error.response && [400, 401, 403, 422].includes(error.response.status)) {
      clearTokens();
      window.dispatchEvent(new Event("auth-expired"));
    }
    throw error;
  }
}

let inFlight = null;

/** Renew the login. One renewal at a time, even across tabs, so a spent token isn't reused. */
export function refreshAccessToken() {
  if (inFlight) return inFlight;

  const before = getRefreshToken();

  const run = async () => {
    // Another tab may have renewed it while this one waited for its turn
    if (getRefreshToken() !== before) return getAccessToken();
    return requestNewTokens();
  };

  const task = navigator.locks ? navigator.locks.request("uom-refresh", run) : run();
  inFlight = task.finally(() => {
    inFlight = null;
  });

  return inFlight;
}

// Sign-in pages report their own 401s; logging out everywhere needs a valid login
function canRefresh(config) {
  if (!getRefreshToken()) return false;

  const url = config?.url ?? "";
  return !url.startsWith("/auth/") || url === "/auth/logout-all";
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;

    if (
      error.response?.status === 401 &&
      original &&
      !original._retried &&
      canRefresh(original)
    ) {
      original._retried = true;

      // Another request may already have renewed the login while this one was failing
      const sent = original.headers?.Authorization;
      if (sent && sent !== `Bearer ${getAccessToken()}`) {
        return api(original);
      }

      try {
        await refreshAccessToken();
        return api(original);
      } catch {
        // Couldn't renew the login: report the original failure below
      }
    }

    const method = (original?.method ?? "get").toLowerCase();

    // Only reading requests send people to the wake page; a failed save shows its normal error
    if (method === "get" && looksLikeSleepingServer(error)) {
      window.dispatchEvent(new Event("api-unreachable"));
    }
    return Promise.reject(error);
  }
);

export default api;