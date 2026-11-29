import { get } from './api';
import type { DashboardStats } from '@/types';

/**
 * adminService — Module 11: Admin Dashboard
 */
export const adminService = {
  getStats: () =>
    get<DashboardStats>('/admin/stats'),
};
