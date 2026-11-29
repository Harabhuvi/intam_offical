import { get, post, patch } from './api';
import type { Enquiry, PaginatedResponse } from '@/types';

/**
 * enquiriesService — Module 7: Enquiries
 *
 * Public:  POST /enquiries (contact form submission)
 * Admin:   GET /enquiries, PATCH /enquiries/:id/read, etc.
 */
export const enquiriesService = {
  submit: (data: Omit<Enquiry, 'id' | 'status' | 'createdAt'>) =>
    post<Enquiry>('/enquiries', data),

  getAll: (page = 1, limit = 20) =>
    get<PaginatedResponse<Enquiry>>(`/enquiries?page=${page}&limit=${limit}`),

  getById: (id: string) =>
    get<Enquiry>(`/enquiries/${id}`),

  markRead: (id: string) =>
    patch<Enquiry>(`/enquiries/${id}/read`, {}),

  markReplied: (id: string) =>
    patch<Enquiry>(`/enquiries/${id}/replied`, {}),

  archive: (id: string) =>
    patch<Enquiry>(`/enquiries/${id}/archive`, {}),
};
