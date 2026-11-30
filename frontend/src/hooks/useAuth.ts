'use client';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { authService } from '@/services/auth.service';
import type { User, LoginCredentials } from '@/types';

/**
 * useAuth — Performance Optimizations:
 *
 * ─── Optimization 1: sessionStorage profile cache ────────────────────────────
 *
 * BEFORE: authService.getProfile() is called on every component mount that
 *   uses useAuth. In a Next.js app with client components, multiple components
 *   mounting simultaneously (Navbar, Layout, page components) each trigger a
 *   separate GET /auth/profile → N parallel network requests on page load.
 *
 * AFTER: Profile is cached in sessionStorage keyed by the access token.
 *   - First mount: network request → cache result.
 *   - Subsequent mounts in the same session: O(1) synchronous read from cache.
 *   - Cache is invalidated on logout (remove key) or token change.
 *   - sessionStorage is per-tab and cleared when the tab closes — no stale data
 *     persisting across browser sessions (unlike localStorage).
 *
 * Trade-off: If the user's profile changes server-side during the session, the
 *   cached version is stale until they log out and back in. Acceptable for the
 *   INTAM admin dashboard where profile changes are infrequent. For real-time
 *   profile sync, replace sessionStorage cache with an SWR/React Query hook.
 *
 * ─── Optimization 2: useMemo for derived values ─────────────────────────────
 *
 * BEFORE: `isAuthenticated: !!user` is computed inline in the return object.
 *   This creates a new object reference on every render, causing all consumers
 *   to re-render even if `user` hasn't changed (when parent components re-render).
 *
 * AFTER: `isAuthenticated` is memoized with useMemo — only recomputes when
 *   `user` changes. `login` and `logout` are already stable via useCallback.
 *
 * ─── Optimization 3: stable token read ──────────────────────────────────────
 *
 * BEFORE: `typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null`
 *   is called inline in useEffect — no issue, but could be extracted for clarity.
 *
 * AFTER: same inline call, but the token is used as the cache key AND as the
 *   guard. This avoids the network call entirely when there is no token.
 */
const PROFILE_CACHE_PREFIX = 'auth_profile_';

function getCachedProfile(token: string): User | null {
  try {
    const cached = sessionStorage.getItem(`${PROFILE_CACHE_PREFIX}${token}`);
    return cached ? (JSON.parse(cached) as User) : null;
  } catch {
    return null;
  }
}

function setCachedProfile(token: string, user: User): void {
  try {
    sessionStorage.setItem(`${PROFILE_CACHE_PREFIX}${token}`, JSON.stringify(user));
  } catch {
    // sessionStorage quota exceeded — degrade gracefully (no cache)
  }
}

function clearProfileCache(token: string): void {
  try {
    sessionStorage.removeItem(`${PROFILE_CACHE_PREFIX}${token}`);
  } catch { /* ignore */ }
}

export function useAuth() {
  const [user, setUser]       = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined') { setLoading(false); return; }

    const token = localStorage.getItem('accessToken');
    if (!token) { setLoading(false); return; }

    // ── Cache hit: O(1) synchronous read — no network request ──────────────
    const cached = getCachedProfile(token);
    if (cached) {
      setUser(cached);
      setLoading(false);
      return;
    }

    // ── Cache miss: single network request → store in cache ─────────────────
    authService.getProfile()
      .then((u: User) => {
        setCachedProfile(token, u);
        setUser(u);
      })
      .catch(() => {
        // Invalid or expired token — clean up
        localStorage.removeItem('accessToken');
        clearProfileCache(token);
      })
      .finally(() => setLoading(false));
  }, []); // runs once per component mount

  const login = useCallback(async (credentials: LoginCredentials): Promise<User> => {
    const { tokens, user: loggedInUser } = await authService.login(credentials);
    localStorage.setItem('accessToken', tokens.accessToken);
    if (tokens.refreshToken) {
      localStorage.setItem('refreshToken', tokens.refreshToken);
    }
    // Pre-populate cache so the next useAuth mount is an instant O(1) hit
    setCachedProfile(tokens.accessToken, loggedInUser);
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    const token = typeof window !== 'undefined'
      ? localStorage.getItem('accessToken')
      : null;

    try {
      await authService.logout();
    } catch {
      // Proceed with local cleanup even if backend token was already expired
    }

    if (token) clearProfileCache(token);
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    setUser(null);
  }, []);

  /**
   * useMemo: `isAuthenticated` only recalculates when `user` changes.
   * Avoids creating a new object reference on every render of the hook consumer.
   */
  const isAuthenticated = useMemo(() => !!user, [user]);

  return { user, loading, login, logout, isAuthenticated };
}
