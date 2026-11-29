// ─── Entity Types (matching backend entity shapes) ────────────────────────────

import type { Status } from './common';

export interface Product {
  id: string;
  name: string;
  slug: string;
  description?: string;
  shortDescription?: string;
  features?: string[];
  imageUrl?: string;
  sortOrder: number;
  status: Status;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  title: string;
  slug: string;
  client?: string;
  description?: string;
  technologies?: string[];
  imageUrl?: string;
  status: Status;
  startDate?: string;
  endDate?: string;
  isFeatured: boolean;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Service {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  sortOrder: number;
  status: Status;
  createdAt: string;
  updatedAt: string;
}

export interface Page {
  id: string;
  title: string;
  slug: string;
  content?: string;
  metaTitle?: string;
  metaDescription?: string;
  status: Status;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CareerPost {
  id: string;
  title: string;
  department: string;
  location: string;
  type: 'full-time' | 'part-time' | 'contract' | 'remote';
  description?: string;
  requirements?: string[];
  salary?: string;
  isRemote: boolean;
  status: Status;
  createdAt: string;
  updatedAt: string;
}

export interface Enquiry {
  id?: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  serviceType?: string;
  status?: 'new' | 'read' | 'replied' | 'archived';
  createdAt?: string;
}

export interface MediaFile {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  folder: string;
  mediaType: 'image' | 'document' | 'video' | 'other';
  createdAt: string;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  type: 'info' | 'warning' | 'success' | 'error';
  userId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface DashboardStats {
  users: number;
  activeUsers: number;
  products: number;
  projects: number;
  services: number;
  enquiries: number;
  newEnquiries: number;
  careers: number;
  openCareers: number;
  pages: number;
  mediaFiles: number;
  notifications: number;
  unreadNotifications: number;
}
