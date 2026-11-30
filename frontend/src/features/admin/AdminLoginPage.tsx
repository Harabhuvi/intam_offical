'use client';
import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Lock, ArrowRight } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';

const schema = z.object({
  email:    z.string().email('Enter a valid administrator email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

type FormData = z.infer<typeof schema>;

/**
 * AdminLoginPage — Rendered at `/admin`.
 *
 * - If already authenticated with `role === 'admin'`, redirects to `/admin/dashboard`.
 * - If login succeeds for a non-admin account (`viewer` / `editor`), immediately
 *   revokes the session and shows an authorization error.
 */
export default function AdminLoginPage() {
  const router = useRouter();
  const { user, loading: authLoading, isAuthenticated, login, logout } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    if (!authLoading && isAuthenticated && user?.role === 'admin') {
      router.replace('/admin/dashboard');
    }
  }, [authLoading, isAuthenticated, user, router]);

  const onSubmit = async (data: FormData) => {
    setServerError(null);
    try {
      const loggedInUser = await login(data);
      if (loggedInUser.role !== 'admin') {
        await logout();
        setServerError(
          `Access denied: "${loggedInUser.email}" has role "${loggedInUser.role}". Only accounts with the "admin" role can sign into the Admin Panel.`,
        );
        return;
      }
      router.replace('/admin/dashboard');
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : (err as { message?: string })?.message ?? 'Invalid administrator credentials';
      setServerError(msg);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[linear-gradient(135deg,#0f172a_0%,#1e3a8a_100%)]">
        <div className="h-9 w-9 animate-spin rounded-full border-3 border-white/30 border-t-white" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[linear-gradient(135deg,#0f172a_0%,#1e3a8a_100%)] px-4 py-12">
      <div className="w-full max-w-[420px] rounded-2xl bg-white p-7 shadow-[0_20px_60px_rgba(0,0,0,0.35)] sm:p-9">
        {/* Reference Brand Header */}
        <div className="mb-7 flex items-center gap-3">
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
            <p className="text-[0.7rem] font-semibold text-brand-600">
              Enterprise Admin Console
            </p>
          </div>
        </div>

        <h1 className="mb-1 text-[1.4rem] font-extrabold text-gray-900">Administrator Login</h1>
        <p className="mb-6 text-[0.82rem] leading-relaxed text-gray-500">
          Sign in with your administrator credentials to manage products, services, projects,
          careers, and site content.
        </p>

        {serverError && (
          <div
            role="alert"
            className="mb-4 rounded-DEFAULT border border-red-300 bg-red-50 px-3.5 py-2.5 text-[0.82rem] font-medium text-red-700"
          >
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Input
            label="Admin Email"
            type="email"
            placeholder="admin@intamsolutions.com"
            error={errors.email?.message}
            {...register('email')}
          />

          <div className="relative">
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              error={errors.password?.message}
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute top-[29px] right-3 rounded p-1 text-slate-400 hover:text-slate-700"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          <Button type="submit" loading={isSubmitting} className="mt-2 min-h-[48px] w-full">
            <Lock size={15} /> Sign In to Admin Panel <ArrowRight size={15} />
          </Button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
          <span>Protected by RBAC &amp; JWT</span>
          <Link href="/" className="font-bold text-brand-600 hover:underline">
            ← Back to Website
          </Link>
        </div>
      </div>
    </div>
  );
}
