import { get, post, patch, del } from './api';
import type { Page, PaginatedResponse } from '@/types';

function buildQuery(page = 1, limit = 10, search?: string, status?: string): string {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (search?.trim()) params.set('search', search.trim());
  if (status && status !== 'all') params.set('status', status);
  return params.toString();
}

/**
 * pagesService — Module 3: Pages / CMS (Blogs, About Us, Footer content)
 */
export const pagesService = {
  getAll: (page = 1, limit = 10, search?: string, status?: string) =>
    get<PaginatedResponse<Page>>(`/pages?${buildQuery(page, limit, search, status)}`),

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

  unpublish: (id: string) =>
    post<Page>(`/pages/${id}/unpublish`, {}),

  delete: (id: string) =>
    del<void>(`/pages/${id}`),
};
