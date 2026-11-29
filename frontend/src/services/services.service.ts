import { get, post, patch, del } from './api';
import type { Service, PaginatedResponse } from '@/types';

/**
 * servicesService — Module 4: Services
 *
 * Public endpoints (no auth):
 *   GET /services              → paginated list
 *   GET /services/:id          → single service
 *
 * Admin endpoints (require JWT):
 *   POST   /services           → create
 *   PATCH  /services/:id       → update
 *   DELETE /services/:id       → delete
 */
export const servicesService = {
  getAll: (page = 1, limit = 20) =>
    get<PaginatedResponse<Service>>(`/services?page=${page}&limit=${limit}`),

  getById: (id: string) =>
    get<Service>(`/services/${id}`),

  create: (data: Partial<Service>) =>
    post<Service>('/services', data),

  update: (id: string, data: Partial<Service>) =>
    patch<Service>(`/services/${id}`, data),

  delete: (id: string) =>
    del<void>(`/services/${id}`),
};
