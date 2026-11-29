import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import HomePage from '@/features/home/HomePage';
import BlogPage from '@/features/blog/BlogPage';
import { useAuth } from '@/hooks/useAuth';
import { servicesService } from '@/services/services.service';
import { projectsService } from '@/services/projects.service';
import { pagesService } from '@/services/pages.service';
import { authService } from '@/services/auth.service';

jest.mock('@/components/layout/Navbar', () => ({ Navbar: () => <nav data-testid="navbar" /> }));
jest.mock('@/components/layout/Footer', () => ({ Footer: () => <footer data-testid="footer" /> }));
jest.mock('@/services/services.service', () => ({ servicesService: { getAll: jest.fn() } }));
jest.mock('@/services/projects.service', () => ({ projectsService: { getFeatured: jest.fn() } }));
jest.mock('@/services/pages.service', () => ({ pagesService: { getAll: jest.fn() } }));
jest.mock('@/services/auth.service', () => ({ authService: { getProfile: jest.fn(), login: jest.fn(), logout: jest.fn() } }));

describe('Frontend Component, API Integration & Re-Render Tests (RTL)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('HomePage fetches services and featured projects in parallel and renders cards', async () => {
    (servicesService.getAll as jest.Mock).mockResolvedValue({
      data: [{ id: 's1', name: 'Cloud Architecture', description: 'Scalable AWS systems', icon: '☁️' }],
    });
    (projectsService.getFeatured as jest.Mock).mockResolvedValue([
      { id: 'p1', title: 'FinTech Gateway', client: 'GulfPay', description: 'High-throughput payments', technologies: ['NestJS', 'PostgreSQL'], isFeatured: true },
    ]);

    render(<HomePage />);

    expect(await screen.findByText('Cloud Architecture')).toBeInTheDocument();
    expect(await screen.findByText('FinTech Gateway')).toBeInTheDocument();
    expect(screen.getByText('GulfPay')).toBeInTheDocument();
    expect(servicesService.getAll).toHaveBeenCalledWith(1, 6);
    expect(projectsService.getFeatured).toHaveBeenCalledTimes(1);
  });

  it('HomePage degrades gracefully on API error without crashing', async () => {
    (servicesService.getAll as jest.Mock).mockRejectedValue(new Error('Network down'));
    (projectsService.getFeatured as jest.Mock).mockRejectedValue(new Error('Network down'));

    render(<HomePage />);

    expect(await screen.findByText('No services listed yet.')).toBeInTheDocument();
    expect(await screen.findByText('No featured projects yet.')).toBeInTheDocument();
  });

  it('BlogPage filters out draft pages and shows Coming Soon when none published', async () => {
    (pagesService.getAll as jest.Mock).mockResolvedValue({
      data: [{ id: 'pg1', title: 'Draft Post', slug: 'draft-post', status: 'draft' }],
    });

    render(<BlogPage />);

    expect(await screen.findByText('Coming Soon')).toBeInTheDocument();
    expect(screen.queryByText('Draft Post')).not.toBeInTheDocument();
  });

  it('useAuth caches profile in sessionStorage and avoids redundant network calls / re-renders', async () => {
    localStorage.setItem('accessToken', 'cached-jwt');
    sessionStorage.setItem(
      'auth_profile_cached-jwt',
      JSON.stringify({ id: 'u1', email: 'admin@intam.com', role: 'admin' }),
    );

    let renderCount = 0;
    function Consumer() {
      renderCount++;
      const { user, loading, isAuthenticated } = useAuth();
      return <div>{loading ? 'loading' : `${user?.email}:${isAuthenticated}`}</div>;
    }

    render(<Consumer />);
    expect(await screen.findByText('admin@intam.com:true')).toBeInTheDocument();
    // Cache hit => 0 network calls to GET /auth/profile
    expect(authService.getProfile).not.toHaveBeenCalled();
    // Mount (1) + setUser/setLoading batched (2) => <= 2 renders
    expect(renderCount).toBeLessThanOrEqual(2);
  });
});
