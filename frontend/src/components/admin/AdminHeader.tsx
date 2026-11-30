'use client';
import Link from 'next/link';
import { Menu, ChevronRight, ExternalLink, LogOut, ShieldCheck } from 'lucide-react';
import type { User } from '@/types';

interface AdminHeaderProps {
  title: string;
  subtitle?: string;
  breadcrumbs?: Array<{ label: string; href?: string }>;
  user: User | null;
  onOpenSidebar: () => void;
  onLogout: () => void;
  actions?: React.ReactNode;
}

export function AdminHeader({
  title,
  subtitle,
  breadcrumbs = [],
  user,
  onOpenSidebar,
  onLogout,
  actions,
}: AdminHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Left: Mobile toggle + Breadcrumbs */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Open navigation menu"
            className="inline-flex items-center justify-center rounded-DEFAULT border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
          >
            <Menu size={20} />
          </button>

          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-semibold">
            <Link
              href="/admin/dashboard"
              className="text-slate-500 transition hover:text-brand-600"
            >
              Admin
            </Link>
            {breadcrumbs.map((crumb, idx) => (
              <span key={crumb.label + idx} className="flex items-center gap-1.5">
                <ChevronRight size={13} className="text-slate-400" />
                {crumb.href ? (
                  <Link href={crumb.href} className="text-slate-500 hover:text-brand-600">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="font-bold text-slate-900">{crumb.label}</span>
                )}
              </span>
            ))}
          </nav>
        </div>

        {/* Right: Live Website Link + Admin Profile Badge + Logout */}
        <div className="flex items-center gap-2.5">
          <Link
            href="/"
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-600 sm:inline-flex"
          >
            <ExternalLink size={13} />
            <span>Live Site</span>
          </Link>

          <div className="hidden items-center gap-2 rounded-full border border-brand-100 bg-brand-50/70 px-3 py-1 text-xs font-bold text-brand-700 md:inline-flex">
            <ShieldCheck size={14} className="text-brand-600" />
            <span>{user?.email ?? 'Admin'}</span>
          </div>

          <button
            type="button"
            onClick={onLogout}
            title="Sign out"
            className="inline-flex items-center gap-1.5 rounded-DEFAULT border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
          >
            <LogOut size={14} />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>

      {/* Page Heading Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 bg-slate-50/60 px-4 py-4 sm:px-6 lg:px-8">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#0f172a] sm:text-2xl">
            {title}
          </h1>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
      </div>
    </header>
  );
}
