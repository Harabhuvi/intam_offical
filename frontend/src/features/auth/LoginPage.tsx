'use client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button, Input } from '@/components/ui';
import { useAuth } from '@/hooks';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const schema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setServerError(null);
    try {
      const user = await login(data);
      router.push(user?.role === 'admin' ? '/admin/dashboard' : '/');
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : (err as { message?: string })?.message ?? 'Invalid email or password';
      setServerError(msg);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[linear-gradient(135deg,#0f172a_0%,#1e3a8a_100%)] px-6 py-12">
      <div className="w-full max-w-[420px] rounded-2xl bg-white p-8 shadow-[0_20px_60px_rgba(0,0,0,0.35)] sm:p-10">
        {/* Reference Brand Header */}
        <Link href="/" className="mb-7 flex items-center gap-3">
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

        <h1 className="mb-1 text-[1.4rem] font-extrabold text-gray-900">Sign In</h1>
        <p className="mb-6 text-[0.82rem] leading-relaxed text-gray-500">
          Enter your credentials to access the INTAM SOLUTIONS platform.
        </p>

        {serverError && (
          <div className="mb-4 rounded-DEFAULT border border-red-300 bg-red-50 px-3.5 py-2.5 text-[0.83rem] font-medium text-red-700">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Input
            label="Email"
            type="email"
            placeholder="admin@intamsolutions.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Password"
            type="password"
            placeholder="••••••••"
            error={errors.password?.message}
            {...register('password')}
          />
          <Button type="submit" loading={isSubmitting} className="mt-2 min-h-[48px] w-full">
            Sign In
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-gray-600">
          Don&apos;t have an account?{' '}
          <Link href="/register" className="font-bold text-brand-600 hover:underline">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}
