import type { Status } from './common';

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  features: string[];
  imageUrl?: string;
  status: Status;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  title: string;
  slug: string;
  client: string;
  description: string;
  technologies: string[];
  imageUrl?: string;
  status: Status;
  startDate: string;
  endDate?: string;
}

export interface Service {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon?: string;
  status: Status;
}

export interface CareerPost {
  id: string;
  title: string;
  department: string;
  location: string;
  type: 'full-time' | 'part-time' | 'contract' | 'remote';
  description: string;
  requirements: string[];
  status: Status;
  postedAt: string;
}

export interface Enquiry {
  id?: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  serviceType?: string;
}
