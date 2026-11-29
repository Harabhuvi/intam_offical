import { get, post, patch } from './api';
import type { AuthTokens, LoginCredentials, RegisterData, User } from '@/types';

/**
 * authService — Module 1: Authentication frontend service
 *
 * Maps directly to backend REST endpoints:
 *   POST  /auth/login            → { tokens, user }
 *   POST  /auth/register         → { tokens, user }
 *   POST  /auth/refresh          → { accessToken, refreshToken, expiresIn }
 *   POST  /auth/logout           → { message }
 *   GET   /auth/profile          → PublicUser
 *   PATCH /auth/change-password  → { message }
 */
export const authService = {
  login: (credentials: LoginCredentials) =>
    post<{ tokens: AuthTokens; user: User }>('/auth/login', credentials),

  register: (data: RegisterData) =>
    post<{ tokens: AuthTokens; user: User }>('/auth/register', data),

  refreshToken: (refreshToken: string) =>
    post<AuthTokens>('/auth/refresh', { refreshToken }),

  logout: () =>
    post<{ message: string }>('/auth/logout', {}),

  getProfile: () =>
    get<User>('/auth/profile'),

  changePassword: (currentPassword: string, newPassword: string) =>
    patch<{ message: string }>('/auth/change-password', { currentPassword, newPassword }),
};
