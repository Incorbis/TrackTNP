/**
 * authApi.js
 *
 * Thin wrappers around the auth endpoints.
 * Import `performLogout` in every dashboard shell instead of
 * duplicating the fetch() + storage-clear logic.
 */

import { apiClient } from "./client";

/**
 * Blacklist the refresh token on the server, then clear local storage.
 * Always navigates to /login afterwards (caller passes navigate).
 *
 * @param {Function} logoutFn  - AuthContext.logout()
 * @param {Function} navigate  - react-router navigate()
 */
export async function performLogout(logoutFn, navigate) {
  try {
    const refreshToken =
      localStorage.getItem("refreshToken") ||
      sessionStorage.getItem("refreshToken");
    if (refreshToken) {
      // Fire-and-forget; we don't block the UI on this
      await apiClient
        .post("/auth/logout/", { refresh: refreshToken })
        .catch(() => {});
    }
  } finally {
    logoutFn();        // clears storage + resets AuthContext user
    navigate("/login");
  }
}
