import { get, post, patch, del } from './api';
import type { Enquiry, PaginatedResponse } from '@/types';

function buildQuery(page = 1, limit = 20, search?: string, status?: string): string {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (search?.trim()) params.set('search', search.trim());
  if (status && status !== 'all') params.set('status', status);
  return params.toString();
}

/**
 * enquiriesService — Module 7: Enquiries
 */
export const enquiriesService = {
  submit: (data: Omit<Enquiry, 'id' | 'status' | 'createdAt'>) =>
    post<Enquiry>('/enquiries', data),

  getAll: (page = 1, limit = 20, search?: string, status?: string) =>
    get<PaginatedResponse<Enquiry>>(`/enquiries?${buildQuery(page, limit, search, status)}`),

  getById: (id: string) =>
    get<Enquiry>(`/enquiries/${id}`),

  markRead: (id: string) =>
    patch<Enquiry>(`/enquiries/${id}/read`, {}),

  markReplied: (id: string) =>
    patch<Enquiry>(`/enquiries/${id}/replied`, {}),

  archive: (id: string) =>
    patch<Enquiry>(`/enquiries/${id}/archive`, {}),

  delete: (id: string) =>
    del<void>(`/enquiries/${id}`),
};
