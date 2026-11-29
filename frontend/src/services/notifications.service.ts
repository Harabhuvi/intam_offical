import { get, post, patch, del } from './api';
import type { Notification, PaginatedResponse } from '@/types';

/**
 * notificationsService — Module 10: Notifications
 */
export const notificationsService = {
  getAll: (page = 1, limit = 20) =>
    get<PaginatedResponse<Notification>>(`/notifications?page=${page}&limit=${limit}`),

  getForUser: (userId: string, page = 1, limit = 20) =>
    get<PaginatedResponse<Notification>>(`/notifications/user/${userId}?page=${page}&limit=${limit}`),

  getById: (id: string) =>
    get<Notification>(`/notifications/${id}`),

  dispatch: (data: { title: string; body: string; type: Notification['type']; userId?: string }) =>
    post<Notification>('/notifications', data),

  markRead: (id: string) =>
    patch<Notification>(`/notifications/${id}/read`, {}),

  delete: (id: string) =>
    del<void>(`/notifications/${id}`),
};
