import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import HomePage from '@/features/home/HomePage';
import BlogPage from '@/features/blog/BlogPage';
import ProjectsPage from '@/features/projects/ProjectsPage';
import ProductsPage from '@/features/products/ProductsPage';
import { useAuth } from '@/hooks/useAuth';
import { servicesService } from '@/services/services.service';
import { projectsService } from '@/services/projects.service';
import { pagesService } from '@/services/pages.service';
import { productsService } from '@/services/products.service';
import { authService } from '@/services/auth.service';

jest.mock('@/components/layout/Navbar', () => ({ Navbar: () => <nav data-testid="navbar" /> }));
jest.mock('@/components/layout/Footer', () => ({ Footer: () => <footer data-testid="footer" /> }));
jest.mock('@/services/services.service', () => ({ servicesService: { getAll: jest.fn() } }));
jest.mock('@/services/projects.service', () => ({
  projectsService: { getAll: jest.fn(), getFeatured: jest.fn(), getById: jest.fn() },
}));
jest.mock('@/services/pages.service', () => ({ pagesService: { getAll: jest.fn() } }));
jest.mock('@/services/products.service', () => ({
  productsService: { getAll: jest.fn(), getById: jest.fn() },
}));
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

  it('ProjectsPage renders compact hero, alternating showcase cards, and case study links from API', async () => {
    (projectsService.getAll as jest.Mock).mockResolvedValue({
      data: [
        {
          id: 'proj-1',
          title: 'Smart Campus Access Grid',
          slug: 'smart-campus-access-grid',
          client: 'Metro Tech Park',
          description: 'Biometric turnstiles and ANPR perimeter integration.',
          technologies: ['NestJS', 'MQTT', 'PostgreSQL'],
          status: 'published',
          isFeatured: true,
        },
        {
          id: 'proj-2',
          title: 'Automated Cold-Chain Telemetry',
          slug: 'automated-cold-chain-telemetry',
          client: 'Apex Logistics',
          description: 'Real-time IoT sensor monitoring and alerting dashboard.',
          technologies: ['Next.js', 'TypeScript'],
          status: 'published',
          isFeatured: false,
        },
      ],
    });

    render(<ProjectsPage />);

    expect(screen.getByRole('heading', { name: 'Our Projects' })).toBeInTheDocument();
    expect(
      screen.getByText(
        'Transforming ideas into intelligent digital solutions through technology, innovation and engineering.',
      ),
    ).toBeInTheDocument();

    expect(await screen.findByText('Smart Campus Access Grid')).toBeInTheDocument();
    expect(screen.getByText('Automated Cold-Chain Telemetry')).toBeInTheDocument();
    expect(screen.getByText('Metro Tech Park')).toBeInTheDocument();
    expect(screen.getByText('Apex Logistics')).toBeInTheDocument();

    const caseStudyLinks = screen.getAllByRole('link', { name: /CASE STUDY DETAILS/i });
    expect(caseStudyLinks).toHaveLength(2);
    expect(caseStudyLinks[0]).toHaveAttribute('href', '/projects/smart-campus-access-grid');
    expect(caseStudyLinks[1]).toHaveAttribute('href', '/projects/automated-cold-chain-telemetry');
  });

  it('ProjectsPage displays clean empty state and never renders fake projects when API returns empty', async () => {
    (projectsService.getAll as jest.Mock).mockResolvedValue({ data: [] });

    render(<ProjectsPage />);

    expect(await screen.findByText('No projects published yet')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /CASE STUDY DETAILS/i })).not.toBeInTheDocument();
  });

  it('BlogPage renders dark hero, category tabs, alternating editorial cards, and filters dynamically', async () => {
    (pagesService.getAll as jest.Mock).mockResolvedValue({
      data: [
        {
          id: 'b1',
          title: 'Zero-Blind-Spot IP CCTV Architecture',
          slug: 'zero-blind-spot-ip-cctv',
          status: 'published',
          publishedAt: '2026-02-10T00:00:00.000Z',
          content: JSON.stringify({
            category: 'Electronic Security',
            tags: ['IP CCTV', 'PoE'],
            author: 'Mohammed Irfan · Lead Systems Architect',
            readTime: '6 min read',
            excerpt: 'Field guide to lens geometry and PoE rings.',
            body: 'Full article body here.',
          }),
        },
        {
          id: 'b2',
          title: 'Multi-Branch Telemetry with NestJS',
          slug: 'multi-branch-telemetry-nestjs',
          status: 'published',
          publishedAt: '2026-03-05T00:00:00.000Z',
          content: JSON.stringify({
            category: 'Enterprise Software',
            tags: ['NestJS', 'PostgreSQL'],
            author: 'Thouseef Ahmed · Senior Full-Stack Engineer',
            readTime: '7 min read',
            excerpt: 'Centralizing IoT telemetry across enterprise facilities.',
            body: 'Full software guide here.',
          }),
        },
      ],
    });

    render(<BlogPage />);

    expect(
      screen.getByRole('heading', { name: /INTAM Technical Journal & Blog/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Practical insights, engineering guides, technology trends and innovative solutions.',
      ),
    ).toBeInTheDocument();

    expect(await screen.findByText('Zero-Blind-Spot IP CCTV Architecture')).toBeInTheDocument();
    expect(screen.getByText('Multi-Branch Telemetry with NestJS')).toBeInTheDocument();
    expect(screen.getByText('Mohammed Irfan')).toBeInTheDocument();
    expect(screen.getByText('Lead Systems Architect')).toBeInTheDocument();

    const readLinks = screen.getAllByRole('link', { name: /Read Full Article/i });
    expect(readLinks).toHaveLength(2);
    expect(readLinks[0]).toHaveAttribute('href', '/blog/zero-blind-spot-ip-cctv');

    // Filter by Enterprise Software without page reload
    fireEvent.click(screen.getByRole('tab', { name: 'Enterprise Software' }));
    await waitFor(() => {
      expect(
        screen.queryByText('Zero-Blind-Spot IP CCTV Architecture'),
      ).not.toBeInTheDocument();
    });
    expect(screen.getByText('Multi-Branch Telemetry with NestJS')).toBeInTheDocument();
  });

  it('ProductsPage renders dedicated 3-area showcase sections, accordions, search, and detail modal', async () => {
    const mockProduct = {
      id: 'prod-1',
      name: 'INTAM CommandHub Unified Site Platform',
      slug: 'intam-commandhub-site-suite',
      shortDescription: 'Enterprise web & mobile command center for multi-site operations.',
      description:
        'Built on NestJS, Next.js, and PostgreSQL to unify CCTV health and visitor passes.\n\nEliminates fragmented apps across multi-branch campuses.',
      features: [
        'Live multi-branch NVR heartbeat monitoring',
        'Role-based access control (RBAC) audit trails',
      ],
      imageUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71',
      sortOrder: 1,
      status: 'published',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };

    (productsService.getAll as jest.Mock).mockResolvedValue({ data: [mockProduct] });
    (productsService.getById as jest.Mock).mockResolvedValue(mockProduct);

    render(<ProductsPage />);

    expect(
      await screen.findByRole('heading', { name: 'INTAM CommandHub Unified Site Platform' }),
    ).toBeInTheDocument();
    expect(productsService.getAll).toHaveBeenCalledWith(1, 50);

    // Interactive accordion panels (Overview open by default; switch to Key Features)
    expect(screen.getByRole('button', { name: 'Overview' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Key Features' }));
    expect(screen.getByRole('button', { name: 'Key Features' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );

    // Primary Request Demo CTA & Secondary View Details modal trigger
    expect(screen.getByRole('link', { name: /Request Demo/i })).toHaveAttribute(
      'href',
      '/contact?product=intam-commandhub-site-suite',
    );
    fireEvent.click(screen.getByRole('button', { name: /View Details/i }));
    expect(await screen.findByText(/Request Demo \/ Quote/i)).toBeInTheDocument();
  });
});
