'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldAlert, LogOut, Home } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui';

/**
 * ProtectedAdminRoute — Enforces authentication AND strict `role === 'admin'` RBAC.
 *
 * Rules:
 *   - Unauthenticated users -> redirected to `/admin` (Admin Login page).
 *   - Authenticated users with `viewer` or `editor` role -> blocked with 403 UI.
 *   - Only authenticated users with `role === 'admin'` render children.
 */
export function ProtectedAdminRoute({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, loading, isAuthenticated, logout } = useAuth();

  useEffect(() => {
    if (!loading && (!isAuthenticated || !user)) {
      router.replace('/admin');
    }
  }, [loading, isAuthenticated, user, router]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#f1f5f9]">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-brand-600" />
        <p className="text-sm font-semibold text-slate-600">Verifying administrator session…</p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  if (user.role !== 'admin') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[linear-gradient(135deg,#0f172a_0%,#1e3a8a_100%)] px-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-[0_20px_60px_rgba(0,0,0,0.35)]">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <ShieldAlert size={28} />
          </div>
          <h1 className="text-xl font-extrabold text-gray-900">Administrator Access Required</h1>
          <p className="mt-2 text-sm leading-relaxed text-gray-600">
            Your account (<strong>{user.email}</strong>) has the{' '}
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-bold uppercase text-slate-700">
              {user.role}
            </span>{' '}
            role. Only users with the <strong>admin</strong> role can access the INTAM SOLUTIONS
            Admin Panel.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Button
              variant="danger"
              onClick={async () => {
                await logout();
                router.replace('/admin');
              }}
            >
              <LogOut size={16} /> Sign in as Admin
            </Button>
            <Button variant="secondary" asChild>
              <Link href="/">
                <Home size={16} /> Public Website
              </Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
