import { get, post, patch, del } from './api';
import type { Product, PaginatedResponse } from '@/types';

/**
 * productsService — Module 5: Products
 */
export const productsService = {
  getAll: (page = 1, limit = 10) =>
    get<PaginatedResponse<Product>>(`/products?page=${page}&limit=${limit}`),

  getById: (id: string) =>
    get<Product>(`/products/${id}`),

  create: (data: Partial<Product>) =>
    post<Product>('/products', data),

  update: (id: string, data: Partial<Product>) =>
    patch<Product>(`/products/${id}`, data),

  publish: (id: string) =>
    post<Product>(`/products/${id}/publish`, {}),

  delete: (id: string) =>
    del<void>(`/products/${id}`),
};
