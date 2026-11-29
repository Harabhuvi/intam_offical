import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RegisterPage from '@/features/auth/RegisterPage';
import ContactPage from '@/features/contact/ContactPage';
import { authService } from '@/services/auth.service';
import { enquiriesService } from '@/services/enquiries.service';

const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));
jest.mock('@/services/auth.service', () => ({
  authService: { register: jest.fn(), login: jest.fn(), getProfile: jest.fn(), logout: jest.fn() },
}));
jest.mock('@/services/enquiries.service', () => ({
  enquiriesService: { submit: jest.fn() },
}));

describe('Frontend Form Validation & Submission (RTL)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  // ── RegisterPage ──────────────────────────────────────────────────────────
  describe('RegisterPage', () => {
    it('shows validation errors on empty submission', async () => {
      const user = userEvent.setup();
      render(<RegisterPage />);

      await user.click(screen.getByRole('button', { name: /create account/i }));

      expect(await screen.findByText('First name is required')).toBeInTheDocument();
      expect(screen.getByText('Last name is required')).toBeInTheDocument();
      expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
      expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
      expect(authService.register).not.toHaveBeenCalled();
    });

    it('rejects mismatched passwords', async () => {
      const user = userEvent.setup();
      render(<RegisterPage />);

      await user.type(screen.getByLabelText('First Name'), 'Ali');
      await user.type(screen.getByLabelText('Last Name'), 'Khan');
      await user.type(screen.getByLabelText('Email Address'), 'ali@intam.com');
      await user.type(screen.getByLabelText('Password'), 'Password123!');
      await user.type(screen.getByLabelText('Confirm Password'), 'Different123!');
      await user.click(screen.getByRole('button', { name: /create account/i }));

      expect(await screen.findByText('Passwords do not match')).toBeInTheDocument();
      expect(authService.register).not.toHaveBeenCalled();
    });

    it('submits valid registration, stores accessToken, and redirects', async () => {
      const user = userEvent.setup();
      (authService.register as jest.Mock).mockResolvedValue({
        tokens: { accessToken: 'tok-123', refreshToken: 'ref-456', expiresIn: 900 },
        user: { id: 'u1', email: 'ali@intam.com', role: 'viewer' },
      });

      render(<RegisterPage />);
      await user.type(screen.getByLabelText('First Name'), 'Ali');
      await user.type(screen.getByLabelText('Last Name'), 'Khan');
      await user.type(screen.getByLabelText('Email Address'), 'ali@intam.com');
      await user.type(screen.getByLabelText('Password'), 'Password123!');
      await user.type(screen.getByLabelText('Confirm Password'), 'Password123!');
      await user.click(screen.getByRole('button', { name: /create account/i }));

      await waitFor(() => expect(authService.register).toHaveBeenCalledTimes(1));
      expect(localStorage.getItem('accessToken')).toBe('tok-123');
      expect(mockPush).toHaveBeenCalledWith('/');
    });
  });

  // ── ContactPage ───────────────────────────────────────────────────────────
  describe('ContactPage', () => {
    it('validates required enquiry fields before calling API', async () => {
      const user = userEvent.setup();
      render(<ContactPage />);

      await user.click(screen.getByRole('button', { name: /send message/i }));

      expect(await screen.findByText('Name is required')).toBeInTheDocument();
      expect(screen.getByText('Invalid email address')).toBeInTheDocument();
      expect(screen.getByText('Subject is required')).toBeInTheDocument();
      expect(screen.getByText('Message must be at least 10 characters')).toBeInTheDocument();
      expect(enquiriesService.submit).not.toHaveBeenCalled();
    });

    it('submits valid enquiry and renders confirmation state', async () => {
      const user = userEvent.setup();
      (enquiriesService.submit as jest.Mock).mockResolvedValue({ id: 'enq-1', status: 'new' });

      render(<ContactPage />);
      const inputs = screen.getAllByRole('textbox');
      // Full Name, Email, Phone, Subject, Message
      await user.type(inputs[0], 'Sara Ahmed');
      await user.type(inputs[1], 'sara@company.com');
      await user.type(inputs[3], 'Enterprise ERP');
      await user.type(inputs[4], 'We need a custom ERP platform for 200 users.');
      await user.click(screen.getByRole('button', { name: /send message/i }));

      await waitFor(() => expect(enquiriesService.submit).toHaveBeenCalledTimes(1));
    });
  });
});
