import { get, post, del } from './api';
import type { MediaFile, PaginatedResponse } from '@/types';

/**
 * mediaService — Module 9: Media / Uploads
 */
export const mediaService = {
  getAll: (page = 1, limit = 20) =>
    get<PaginatedResponse<MediaFile>>(`/media?page=${page}&limit=${limit}`),

  getById: (id: string) =>
    get<MediaFile>(`/media/${id}`),

  upload: (file: File, folder = 'general') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);
    return post<MediaFile>('/media/upload', formData);
  },

  delete: (id: string) =>
    del<void>(`/media/${id}`),
};
