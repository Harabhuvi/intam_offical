'use client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authService } from '@/services/auth.service';

/**
 * RegisterPage — Module 2: Users (Registration)
 *
 * OOP: Encapsulation — form state managed locally; auth tokens stored in
 *   localStorage only after a successful API response.
 * DSA: N/A — single-record write.
 * Validation: zod schema (client) + NestJS ValidationPipe (server).
 *
 * On success: tokens → localStorage, redirect to dashboard or home.
 * On failure: displays server error message beneath the submit button.
 */

const schema = z
  .object({
    firstName:       z.string().min(1, 'First name is required').max(50),
    lastName:        z.string().min(1, 'Last name is required').max(50),
    email:           z.string().email('Enter a valid email address'),
    password:        z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type FormData = z.infer<typeof schema>;

function InputField({
  label,
  id,
  type = 'text',
  error,
  registration,
}: {
  label: string;
  id: string;
  type?: string;
  error?: string;
  registration: ReturnType<ReturnType<typeof useForm<FormData>>['register']>;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-1">
        {label}
      </label>
      <input
        id={id}
        type={type}
        className={`w-full rounded-lg border px-4 py-2.5 text-sm text-gray-900 outline-none
          transition-colors placeholder:text-gray-400
          ${error
            ? 'border-red-400 bg-red-50 focus:border-red-500 focus:ring-2 focus:ring-red-200'
            : 'border-gray-300 bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-100'
          }`}
        {...registration}
      />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

export default function RegisterPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setServerError(null);
    try {
      const { tokens, user } = await authService.register({
        firstName: data.firstName,
        lastName:  data.lastName,
        email:     data.email,
        password:  data.password,
      });

      // Persist tokens — useAuth hook reads from localStorage on next mount
      if (typeof window !== 'undefined') {
        localStorage.setItem('accessToken', tokens.accessToken);
        if (tokens.refreshToken) {
          localStorage.setItem('refreshToken', tokens.refreshToken);
        }
      }

      // Redirect admin to dashboard, regular user to home
      router.push(user.role === 'admin' ? '/admin' : '/');
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ??
        'Registration failed. Please try again.';
      setServerError(msg);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md">
        {/* ── Card ───────────────────────────────────────────────────── */}
        <div className="rounded-2xl bg-white px-8 py-10 shadow-lg border border-gray-100">
          {/* Logo / brand */}
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600 text-white font-bold text-lg shadow">
              IS
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Create Account</h1>
            <p className="mt-1 text-sm text-gray-500">Join INTAM SOLUTIONS</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            {/* Name row */}
            <div className="grid grid-cols-2 gap-3">
              <InputField
                label="First Name"
                id="firstName"
                error={errors.firstName?.message}
                registration={register('firstName')}
              />
              <InputField
                label="Last Name"
                id="lastName"
                error={errors.lastName?.message}
                registration={register('lastName')}
              />
            </div>

            <InputField
              label="Email Address"
              id="email"
              type="email"
              error={errors.email?.message}
              registration={register('email')}
            />

            <InputField
              label="Password"
              id="password"
              type="password"
              error={errors.password?.message}
              registration={register('password')}
            />

            <InputField
              label="Confirm Password"
              id="confirmPassword"
              type="password"
              error={errors.confirmPassword?.message}
              registration={register('confirmPassword')}
            />

            {/* Server-side error */}
            {serverError && (
              <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                {serverError}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-brand-600 py-3 text-sm font-semibold text-white
                hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2
                disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.4 0 0 5.4 0 12h4z" />
                  </svg>
                  Creating Account…
                </span>
              ) : (
                'Create Account'
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-500">
            Already have an account?{' '}
            <Link href="/login" className="font-medium text-brand-600 hover:text-brand-700 hover:underline">
              Sign In
            </Link>
          </p>
        </div>

        {/* Footer note */}
        <p className="mt-4 text-center text-xs text-gray-400">
          By creating an account you agree to our Terms of Service and Privacy Policy.
        </p>
      </div>
    </div>
  );
}
