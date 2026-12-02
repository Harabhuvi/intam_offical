import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginPage from '@/features/auth/LoginPage';
import { ProtectedAdminRoute } from '@/components/admin/ProtectedAdminRoute';
import AdminDashboardPage from '@/features/admin/AdminDashboardPage';
import { useAuth } from '@/hooks/useAuth';
import { adminService } from '@/services/admin.service';
import { enquiriesService } from '@/services/enquiries.service';

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockLogin = jest.fn();
const mockLogout = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
  usePathname: () => '/admin/dashboard',
}));

jest.mock('@/hooks', () => ({
  useAuth: () => ({ login: mockLogin, logout: mockLogout }),
}));

jest.mock('@/hooks/useAuth', () => ({
  useAuth: jest.fn(),
}));

jest.mock('@/components/admin/AdminSidebar', () => ({
  AdminSidebar: () => <aside data-testid="admin-sidebar" />,
}));

jest.mock('@/components/admin/AdminHeader', () => ({
  AdminHeader: ({ title, actions }: { title: string; actions?: React.ReactNode }) => (
    <header>
      <h1>{title}</h1>
      {actions}
    </header>
  ),
}));

jest.mock('@/services/admin.service', () => ({
  adminService: { getStats: jest.fn() },
}));

jest.mock('@/services/enquiries.service', () => ({
  enquiriesService: {
    getAll: jest.fn(),
    getById: jest.fn(),
    markRead: jest.fn(),
    markReplied: jest.fn(),
    archive: jest.fn(),
    delete: jest.fn(),
  },
}));

describe('Authentication UI, Admin Route Guard & AdminDashboardPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useAuth as jest.Mock).mockReturnValue({
      user: { id: 'a1', email: 'admin@intam.com', role: 'admin', firstName: 'Root', lastName: 'Admin' },
      loading: false,
      isAuthenticated: true,
      logout: mockLogout,
    });
  });

  describe('LoginPage', () => {
    it('shows validation errors for invalid email and short password', async () => {
      const user = userEvent.setup();
      render(<LoginPage />);

      await user.type(screen.getByLabelText('Email'), 'invalid-email');
      await user.type(screen.getByLabelText('Password'), '1234');
      await user.click(screen.getByRole('button', { name: 'Sign In' }));

      expect(await screen.findByText('Invalid email')).toBeInTheDocument();
      expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
      expect(mockLogin).not.toHaveBeenCalled();
    });

    it('redirects admins to /admin/dashboard and shows server errors on failure', async () => {
      const user = userEvent.setup();
      mockLogin
        .mockResolvedValueOnce({ id: 'a1', email: 'admin@intam.com', role: 'admin' })
        .mockRejectedValueOnce(new Error('Invalid credentials'));

      render(<LoginPage />);
      await user.type(screen.getByLabelText('Email'), 'admin@intam.com');
      await user.type(screen.getByLabelText('Password'), 'SecretPass123');
      await user.click(screen.getByRole('button', { name: 'Sign In' }));

      await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/admin/dashboard'));

      await user.click(screen.getByRole('button', { name: 'Sign In' }));
      expect(await screen.findByText('Invalid credentials')).toBeInTheDocument();
    });
  });

  describe('ProtectedAdminRoute', () => {
    it('redirects unauthenticated visitors and blocks non-admin roles', () => {
      (useAuth as jest.Mock).mockReturnValueOnce({
        user: null,
        loading: false,
        isAuthenticated: false,
        logout: mockLogout,
      });

      const { rerender } = render(
        <ProtectedAdminRoute>
          <div>Secret Panel</div>
        </ProtectedAdminRoute>,
      );

      expect(mockReplace).toHaveBeenCalledWith('/admin');
      expect(screen.queryByText('Secret Panel')).not.toBeInTheDocument();

      (useAuth as jest.Mock).mockReturnValueOnce({
        user: { id: 'v1', email: 'viewer@intam.com', role: 'viewer' },
        loading: false,
        isAuthenticated: true,
        logout: mockLogout,
      });

      rerender(
        <ProtectedAdminRoute>
          <div>Secret Panel</div>
        </ProtectedAdminRoute>,
      );

      expect(screen.getByText('Administrator Access Required')).toBeInTheDocument();
      expect(screen.queryByText('Secret Panel')).not.toBeInTheDocument();
    });
  });

  describe('AdminDashboardPage', () => {
    it('renders platform metrics, enquiry rows, and supports marking enquiries read', async () => {
      const user = userEvent.setup();
      (adminService.getStats as jest.Mock).mockResolvedValue({
        users: 5,
        activeUsers: 4,
        products: 9,
        projects: 6,
        services: 4,
        pages: 7,
        mediaFiles: 12,
        enquiries: 20,
        newEnquiries: 3,
        careers: 5,
        openCareers: 2,
        notifications: 8,
        unreadNotifications: 1,
      });
      (enquiriesService.getAll as jest.Mock).mockResolvedValue({
        data: [
          {
            id: 'enq-1',
            name: 'Kiran Patel',
            email: 'kiran@corp.com',
            subject: 'Perimeter CCTV',
            message: 'Requesting site survey.',
            status: 'new',
            createdAt: '2026-02-01T00:00:00.000Z',
          },
        ],
        total: 1,
        totalPages: 1,
      });
      (enquiriesService.markRead as jest.Mock).mockResolvedValue({});

      render(<AdminDashboardPage />);

      expect(await screen.findByText('Kiran Patel')).toBeInTheDocument();
      expect(screen.getByText('Perimeter CCTV')).toBeInTheDocument();
      expect(screen.getByText('20')).toBeInTheDocument();

      await user.click(screen.getByTitle('Mark as Read'));
      await waitFor(() => expect(enquiriesService.markRead).toHaveBeenCalledWith('enq-1'));
    });

    it('renders error and empty states cleanly when enquiry fetches fail or return empty', async () => {
      const user = userEvent.setup();
      (adminService.getStats as jest.Mock).mockResolvedValue(null);
      (enquiriesService.getAll as jest.Mock)
        .mockRejectedValueOnce(new Error('API timeout'))
        .mockResolvedValueOnce({ data: [], total: 0, totalPages: 1 });

      render(<AdminDashboardPage />);

      expect(await screen.findByText('API timeout')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /Retry/i }));
      expect(await screen.findByText('No enquiries match your filter')).toBeInTheDocument();
    });
  });
});
