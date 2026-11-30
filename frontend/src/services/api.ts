import axios, { type AxiosInstance, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';

/**
 * API Client — Module 1: Authentication prerequisite
 *
 * Base URL includes /api/v1 prefix to match NestJS global prefix.
 * Interceptors:
 *   - Request:  Attach JWT from localStorage
 *   - Response: Unwrap { success, data } envelope; on 401 attempt automatic
 *               refresh token rotation once before redirecting to /admin or /login.
 */
const BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000') + '/api/v1';

export const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15_000,
});

// ── Request interceptor: attach JWT ─────────────────────────────────────────
apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshAccessToken(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  const refreshToken = localStorage.getItem('refreshToken');
  if (!refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${BASE_URL}/auth/refresh`, { refreshToken }, { timeout: 10_000 })
      .then((res) => {
        const payload = res.data && 'data' in res.data ? res.data.data : res.data;
        const newAccess: string | undefined = payload?.accessToken;
        const newRefresh: string | undefined = payload?.refreshToken;
        if (newAccess) {
          localStorage.setItem('accessToken', newAccess);
          if (newRefresh) localStorage.setItem('refreshToken', newRefresh);
          return newAccess;
        }
        return null;
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

// ── Response interceptor: unwrap envelope + handle auth errors ───────────────
apiClient.interceptors.response.use(
  (response) => {
    if (response.data && 'data' in response.data) {
      response.data = response.data.data;
    }
    return response;
  },
  async (error) => {
    const originalConfig = error.config as RetryableConfig | undefined;
    const isAuthEndpoint =
      originalConfig?.url?.includes('/auth/login') ||
      originalConfig?.url?.includes('/auth/refresh');

    if (
      error.response?.status === 401 &&
      typeof window !== 'undefined' &&
      originalConfig &&
      !originalConfig._retry &&
      !isAuthEndpoint
    ) {
      originalConfig._retry = true;
      const newAccessToken = await tryRefreshAccessToken();
      if (newAccessToken) {
        originalConfig.headers.Authorization = `Bearer ${newAccessToken}`;
        return apiClient(originalConfig);
      }

      // Refresh failed or unavailable: clear credentials and redirect
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      sessionStorage.clear();
      const path = window.location.pathname;
      if (path.startsWith('/admin') && path !== '/admin') {
        window.location.href = '/admin';
      } else if (!path.includes('/login') && path !== '/admin') {
        window.location.href = '/login';
      }
    }

    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      'An unexpected error occurred';
    return Promise.reject(new Error(Array.isArray(message) ? message.join(', ') : message));
  },
);

export async function get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const { data } = await apiClient.get<T>(url, config);
  return data;
}

export async function post<T>(url: string, body: unknown, config?: AxiosRequestConfig): Promise<T> {
  const { data } = await apiClient.post<T>(url, body, config);
  return data;
}

export async function patch<T>(url: string, body: unknown, config?: AxiosRequestConfig): Promise<T> {
  const { data } = await apiClient.patch<T>(url, body, config);
  return data;
}

export async function put<T>(url: string, body: unknown, config?: AxiosRequestConfig): Promise<T> {
  const { data } = await apiClient.put<T>(url, body, config);
  return data;
}

export async function del<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const { data } = await apiClient.delete<T>(url, config);
  return data;
}
