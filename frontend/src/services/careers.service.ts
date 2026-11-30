import { get, post, patch, del } from './api';
import type { CareerPost, PaginatedResponse } from '@/types';

function buildQuery(page = 1, limit = 10, search?: string, status?: string): string {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (search?.trim()) params.set('search', search.trim());
  if (status && status !== 'all') params.set('status', status);
  return params.toString();
}

/**
 * careersService — Module 8: Careers
 */
export const careersService = {
  getAll: (page = 1, limit = 10, search?: string, status?: string) =>
    get<PaginatedResponse<CareerPost>>(`/careers?${buildQuery(page, limit, search, status)}`),

  getOpen: () =>
    get<CareerPost[]>('/careers/open'),

  getById: (id: string) =>
    get<CareerPost>(`/careers/${id}`),

  create: (data: Partial<CareerPost>) =>
    post<CareerPost>('/careers', data),

  update: (id: string, data: Partial<CareerPost>) =>
    patch<CareerPost>(`/careers/${id}`, data),

  close: (id: string) =>
    post<CareerPost>(`/careers/${id}/close`, {}),

  reopen: (id: string) =>
    post<CareerPost>(`/careers/${id}/reopen`, {}),

  delete: (id: string) =>
    del<void>(`/careers/${id}`),
};
