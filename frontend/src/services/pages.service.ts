import { get, post, patch, del } from './api';
import type { Page, PaginatedResponse } from '@/types';

/**
 * pagesService — Module 3: Pages / CMS
 */
export const pagesService = {
  getAll: (page = 1, limit = 10) =>
    get<PaginatedResponse<Page>>(`/pages?page=${page}&limit=${limit}`),

  getBySlug: (slug: string) =>
    get<Page>(`/pages/slug/${slug}`),

  getById: (id: string) =>
    get<Page>(`/pages/${id}`),

  create: (data: Partial<Page>) =>
    post<Page>('/pages', data),

  update: (id: string, data: Partial<Page>) =>
    patch<Page>(`/pages/${id}`, data),

  publish: (id: string) =>
    post<Page>(`/pages/${id}/publish`, {}),

  delete: (id: string) =>
    del<void>(`/pages/${id}`),
};
