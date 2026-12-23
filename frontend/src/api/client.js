import axios from "axios";

export const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: API_BASE,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");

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

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const method = (error.config?.method ?? "get").toLowerCase();

    // Only reading requests send people to the wake page; a failed save shows its normal error
    if (method === "get" && looksLikeSleepingServer(error)) {
      window.dispatchEvent(new Event("api-unreachable"));
    }
    return Promise.reject(error);
  }
);

export default api;