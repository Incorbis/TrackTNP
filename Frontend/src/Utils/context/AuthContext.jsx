/**
 * AuthContext
 *
 * Single source of truth for the authenticated user across the whole app.
 *
 * Stored shape in localStorage / sessionStorage (key: "user"):
 *   { id, email, name, role, is_verified }
 *
 * Tokens are stored under "accessToken" and "refreshToken".
 * The "remember me" flag is stored under "rememberMe" in localStorage.
 *
 * The token-refresh logic lives in client.js (Axios interceptor).
 * This context only owns the user identity and the login/logout helpers.
 */

import { createContext, useContext, useState, useCallback } from "react";

const AuthContext = createContext(null);

/** Read the persisted user object from whichever storage has it. */
function readStoredUser() {
  try {
    const raw =
      localStorage.getItem("user") || sessionStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);

  /**
   * Called by Auth.jsx after a successful login API response.
   *
   * @param {object} data  - the full response body from POST /api/auth/login/
   *   { access, refresh, user: { id, email, name, role, is_verified } }
   * @param {boolean} remember - whether to persist tokens to localStorage
   */
  const login = useCallback((data, remember) => {
    const storage = remember ? localStorage : sessionStorage;
    const other = remember ? sessionStorage : localStorage;

    // Clear the other storage so stale tokens can't be picked up
    ["accessToken", "refreshToken", "userRole", "user", "rememberMe"].forEach(
      (k) => other.removeItem(k)
    );

    storage.setItem("accessToken", data.access);
    storage.setItem("refreshToken", data.refresh);
    storage.setItem("userRole", data.user.role);
    storage.setItem("user", JSON.stringify(data.user));
    if (remember) localStorage.setItem("rememberMe", "true");

    setUser(data.user);
  }, []);

  /**
   * Called by any dashboard logout handler.
   * Clears both storages and resets user state.
   */
  const logout = useCallback(() => {
    ["accessToken", "refreshToken", "userRole", "user", "rememberMe"].forEach(
      (k) => {
        localStorage.removeItem(k);
        sessionStorage.removeItem(k);
      }
    );
    setUser(null);
  }, []);

  /**
   * Called after the student completes the first-time login profile wizard.
   * Updates the stored user so ProtectedRoute doesn't redirect them back.
   */
  const markVerified = useCallback(() => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, is_verified: true };
      const storage = localStorage.getItem("rememberMe")
        ? localStorage
        : sessionStorage;
      storage.setItem("user", JSON.stringify(updated));
      return updated;
    });
  }, []);

  const updateUser = useCallback((updates) => {
    setUser((previous) => {
      if (!previous) return previous;
      const updated = { ...previous, ...updates };
      const storage = localStorage.getItem("rememberMe")
        ? localStorage
        : sessionStorage;
      storage.setItem("user", JSON.stringify(updated));
      return updated;
    });
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, markVerified, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

/** Convenience hook — throws if used outside <AuthProvider>. */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
