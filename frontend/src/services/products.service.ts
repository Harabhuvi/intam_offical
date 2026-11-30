import { get, post, patch, del } from './api';
import type { Product, PaginatedResponse } from '@/types';

function buildQuery(page = 1, limit = 10, search?: string, status?: string): string {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (search?.trim()) params.set('search', search.trim());
  if (status && status !== 'all') params.set('status', status);
  return params.toString();
}

/**
 * productsService — Module 5: Products
 */
export const productsService = {
  getAll: (page = 1, limit = 10, search?: string, status?: string) =>
    get<PaginatedResponse<Product>>(`/products?${buildQuery(page, limit, search, status)}`),

  getById: (id: string) =>
    get<Product>(`/products/${id}`),

  getBySlug: (slug: string) =>
    get<Product>(`/products/slug/${slug}`),

  create: (data: Partial<Product>) =>
    post<Product>('/products', data),

  update: (id: string, data: Partial<Product>) =>
    patch<Product>(`/products/${id}`, data),

  publish: (id: string) =>
    post<Product>(`/products/${id}/publish`, {}),

  unpublish: (id: string) =>
    post<Product>(`/products/${id}/unpublish`, {}),

  delete: (id: string) =>
    del<void>(`/products/${id}`),
};
