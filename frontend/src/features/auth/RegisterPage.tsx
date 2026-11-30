'use client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authService } from '@/services/auth.service';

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
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="block text-[0.82rem] font-semibold text-gray-700">
        {label}
      </label>
      <input
        id={id}
        type={type}
        className={`w-full rounded-DEFAULT border-[1.5px] px-3.5 py-2.5 text-sm text-gray-900 outline-none transition-all placeholder:text-gray-400 ${
          error
            ? 'border-red-400 bg-red-50 focus:border-red-500 focus:ring-2 focus:ring-red-200'
            : 'border-gray-300 bg-white focus:border-brand-600 focus:ring-[3px] focus:ring-brand-600/12'
        }`}
        {...registration}
      />
      {error && <p className="mt-0.5 text-xs font-medium text-red-600">{error}</p>}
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

      if (typeof window !== 'undefined') {
        localStorage.setItem('accessToken', tokens.accessToken);
        if (tokens.refreshToken) {
          localStorage.setItem('refreshToken', tokens.refreshToken);
        }
      }

      router.push(user.role === 'admin' ? '/admin' : '/');
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ??
        'Registration failed. Please try again.';
      setServerError(msg);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[linear-gradient(135deg,#0f172a_0%,#1e3a8a_100%)] px-4 py-12">
      <div className="w-full max-w-[440px]">
        <div className="rounded-2xl bg-white px-7 py-9 shadow-[0_20px_60px_rgba(0,0,0,0.35)] sm:px-9">
          {/* Reference Brand Header */}
          <Link href="/" className="mb-6 flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] bg-brand-50">
              <svg
                className="h-8 w-8"
                viewBox="0 0 48 48"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <rect width="48" height="48" rx="10" fill="#1e3a8a" />
                <path
                  d="M24 8L10 14v10c0 8.4 5.9 16.3 14 18 8.1-1.7 14-9.6 14-18V14L24 8z"
                  fill="#3b82f6"
                />
                <path
                  d="M20 24l3 3 6-6"
                  stroke="white"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div>
              <p className="text-[0.88rem] font-extrabold tracking-[1px] text-navy">
                INTAM SOLUTIONS
              </p>
              <p className="text-[0.7rem] text-gray-500">
                Smart Security. Intelligent Automation.
              </p>
            </div>
          </Link>

          <h1 className="mb-1 text-[1.4rem] font-extrabold text-gray-900">Create Account</h1>
          <p className="mb-6 text-[0.82rem] text-gray-500">Join the INTAM SOLUTIONS platform</p>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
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

            {serverError && (
              <div className="rounded-DEFAULT border border-red-300 bg-red-50 px-3.5 py-2.5 text-[0.83rem] text-red-700">
                {serverError}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-1 flex min-h-[48px] w-full items-center justify-center rounded-DEFAULT bg-brand-600 px-4 py-3 text-[0.95rem] font-bold text-white transition hover:-translate-y-[1px] hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? 'Creating Account…' : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-500">
            Already have an account?{' '}
            <Link href="/login" className="font-bold text-brand-600 hover:underline">
              Sign In
            </Link>
          </p>
        </div>

        <p className="mt-4 text-center text-xs text-slate-300">
          By creating an account you agree to our Terms of Service and Privacy Policy.
        </p>
      </div>
    </div>
  );
}
