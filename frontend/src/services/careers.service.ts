import { get, post, patch } from './api';
import type { CareerPost, PaginatedResponse } from '@/types';

/**
 * careersService — Module 8: Careers
 * Updated with pagination params and all endpoints.
 */
export const careersService = {
  getAll: (page = 1, limit = 10) =>
    get<PaginatedResponse<CareerPost>>(`/careers?page=${page}&limit=${limit}`),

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
};
