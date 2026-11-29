import axios, { type AxiosInstance, type AxiosRequestConfig } from 'axios';

/**
 * API Client — Module 1: Authentication prerequisite
 *
 * Base URL includes /api/v1 prefix to match NestJS global prefix.
 * Interceptors:
 *   - Request:  Attach JWT from localStorage
 *   - Response: Handle 401 → redirect to login; unwrap { success, data } envelope
 *
 * The backend ResponseInterceptor wraps all responses in:
 *   { success: true, data: T, timestamp: string }
 *
 * We unwrap here so all service callers receive T directly.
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

// ── Response interceptor: unwrap envelope + handle auth errors ───────────────
apiClient.interceptors.response.use(
  (response) => {
    // Backend wraps all responses: { success: true, data: T, timestamp }
    // Unwrap to return T directly so callers never see the envelope.
    if (response.data && 'data' in response.data) {
      response.data = response.data.data;
    }
    return response;
  },
  async (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      // Clear stale token and redirect to login
      localStorage.removeItem('accessToken');
      sessionStorage.clear();
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    // Unwrap validation errors for nicer UX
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
