/**
 * ISP: AdminDashboard is a read-only aggregation surface.
 * Abstraction: Controller depends on this interface, not the concrete service.
 *
 * Performance note: Added `activeUsers` from the aggregation optimization
 * (users table: total + active in one round-trip via COUNT FILTER).
 */
export interface DashboardStats {
  users:               number;
  activeUsers:         number;   // Added: from COUNT FILTER aggregation
  products:            number;
  projects:            number;
  services:            number;
  enquiries:           number;
  newEnquiries:        number;
  careers:             number;
  openCareers:         number;
  pages:               number;
  mediaFiles:          number;
  notifications:       number;
  unreadNotifications: number;
}

export interface IAdminDashboardService {
  getStats(): Promise<DashboardStats>;
}

export const ADMIN_DASHBOARD_SERVICE = Symbol('IAdminDashboardService');
