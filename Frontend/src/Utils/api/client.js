/**
 * Axios client — single instance used by every API module.
 *
 * Request interceptor  : attaches the JWT access token from storage.
 * Response interceptor : on 401, silently refreshes the access token and
 *                        retries the original request once.  On second
 *                        failure (or missing refresh token) it clears all
 *                        stored credentials and redirects to /login so the
 *                        user is never left silently logged out.
 */

import axios from "axios";

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api";

export const SESSION_EXPIRED_KEY = "sessionExpired";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
});

// ── helpers ──────────────────────────────────────────────────────────────────

function getToken(key) {
  return localStorage.getItem(key) || sessionStorage.getItem(key) || null;
}

function setToken(key, value) {
  // Store in whichever storage already has the access token so we respect
  // the "remember me" preference set at login.
  if (localStorage.getItem("accessToken")) {
    localStorage.setItem(key, value);
  } else {
    sessionStorage.setItem(key, value);
  }
}

function clearSession() {
  ["accessToken", "refreshToken", "userRole", "user", "rememberMe"].forEach(
    (k) => {
      localStorage.removeItem(k);
      sessionStorage.removeItem(k);
    }
  );
}

/** Drop the dead session and let the sign-in page explain why. */
function expireSession() {
  clearSession();
  sessionStorage.setItem(SESSION_EXPIRED_KEY, "true");
  window.location.replace("/login");
}

// ── request interceptor ───────────────────────────────────────────────────────

apiClient.interceptors.request.use((config) => {
  // These endpoints don't need an access token, and the API answers 401 if an
  // expired one is attached. On logout that would leave the refresh token valid.
  const path = (config.url || "").split("?")[0].replace(/\/+$/, "");
  if (
    path.endsWith("/auth/login") ||
    path.endsWith("/auth/refresh") ||
    path.endsWith("/auth/logout")
  ) {
    return config;
  }

  const token = getToken("accessToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── response interceptor ─────────────────────────────────────────────────────

let _refreshPromise = null; // deduplicate concurrent refresh calls

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;

    // Only attempt refresh for 401s that haven't been retried yet
    if (error.response?.status !== 401 || original._retried) {
      return Promise.reject(error);
    }

    // Don't refresh for auth endpoints themselves
    const path = (original.url || "").split("?")[0].replace(/\/+$/, "");
    if (
      path.endsWith("/auth/login") ||
      path.endsWith("/auth/refresh") ||
      path.endsWith("/auth/logout")
    ) {
      return Promise.reject(error);
    }

    const refreshToken = getToken("refreshToken");
    if (!refreshToken) {
      expireSession();
      return Promise.reject(error);
    }

    // If another request already started a refresh, wait for it
    if (!_refreshPromise) {
      _refreshPromise = axios
        .post(`${API_BASE_URL}/auth/refresh/`, { refresh: refreshToken })
        .then((res) => {
          setToken("accessToken", res.data.access);
          if (res.data.refresh) {
            setToken("refreshToken", res.data.refresh);
          }
          return res.data.access;
        })
        .catch((refreshError) => {
          // Only a rejected token ends the session. An outage or a server error
          // leaves it in place so the next request can try again.
          const refreshStatus = refreshError.response?.status;
          if (refreshStatus >= 400 && refreshStatus < 500) expireSession();
          return Promise.reject(refreshError);
        })
        .finally(() => {
          _refreshPromise = null;
        });
    }

    try {
      const newAccessToken = await _refreshPromise;
      original._retried = true;
      original.headers.Authorization = `Bearer ${newAccessToken}`;
      return apiClient(original);
    } catch {
      return Promise.reject(error);
    }
  }
);
