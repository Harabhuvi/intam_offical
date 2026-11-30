import { get, post, del } from './api';
import type { MediaFile, PaginatedResponse } from '@/types';

/**
 * mediaService — Module 9: Media / Uploads
 */
export const mediaService = {
  getAll: (page = 1, limit = 20, folder?: string) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (folder) params.set('folder', folder);
    return get<PaginatedResponse<MediaFile>>(`/media?${params.toString()}`);
  },

  getById: (id: string) =>
    get<MediaFile>(`/media/${id}`),

  upload: (file: File, folder = 'general') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);
    return post<MediaFile>('/media/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  delete: (id: string) =>
    del<void>(`/media/${id}`),
};
