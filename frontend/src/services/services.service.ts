import { get, post, patch, del } from './api';
import type { Service, PaginatedResponse } from '@/types';

function buildQuery(page = 1, limit = 20, search?: string, status?: string): string {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (search?.trim()) params.set('search', search.trim());
  if (status && status !== 'all') params.set('status', status);
  return params.toString();
}

/**
 * servicesService — Module 4: Services
 */
export const servicesService = {
  getAll: (page = 1, limit = 20, search?: string, status?: string) =>
    get<PaginatedResponse<Service>>(`/services?${buildQuery(page, limit, search, status)}`),

  getById: (id: string) =>
    get<Service>(`/services/${id}`),

  create: (data: Partial<Service>) =>
    post<Service>('/services', data),

  update: (id: string, data: Partial<Service>) =>
    patch<Service>(`/services/${id}`, data),

  delete: (id: string) =>
    del<void>(`/services/${id}`),
};
