import { get, post, patch, del } from './api';
import type { Project, PaginatedResponse } from '@/types';

/**
 * projectsService — Module 6: Projects
 */
export const projectsService = {
  getAll: (page = 1, limit = 10) =>
    get<PaginatedResponse<Project>>(`/projects?page=${page}&limit=${limit}`),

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

  delete: (id: string) =>
    del<void>(`/projects/${id}`),
};
