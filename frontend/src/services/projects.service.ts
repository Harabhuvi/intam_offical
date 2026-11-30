import { get, post, patch, del } from './api';
import type { Project, PaginatedResponse } from '@/types';

function buildQuery(page = 1, limit = 10, search?: string, status?: string): string {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (search?.trim()) params.set('search', search.trim());
  if (status && status !== 'all') params.set('status', status);
  return params.toString();
}

/**
 * projectsService — Module 6: Projects
 */
export const projectsService = {
  getAll: (page = 1, limit = 10, search?: string, status?: string) =>
    get<PaginatedResponse<Project>>(`/projects?${buildQuery(page, limit, search, status)}`),

  getFeatured: () =>
    get<Project[]>('/projects/featured'),

  getById: (id: string) =>
    get<Project>(`/projects/${id}`),

  create: (data: Partial<Project>) =>
    post<Project>('/projects', data),

  update: (id: string, data: Partial<Project>) =>
    patch<Project>(`/projects/${id}`, data),

  publish: (id: string) =>
    post<Project>(`/projects/${id}/publish`, {}),

  unpublish: (id: string) =>
    post<Project>(`/projects/${id}/unpublish`, {}),

  delete: (id: string) =>
    del<void>(`/projects/${id}`),
};
