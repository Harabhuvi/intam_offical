'use client';
import Link from 'next/link';
import * as NextNavigation from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  Wrench,
  FolderKanban,
  Briefcase,
  FileText,
  Info,
  PanelBottom,
  ExternalLink,
  LogOut,
  X,
} from 'lucide-react';
import type { User } from '@/types';

export interface AdminNavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ size?: number | string; className?: string }>;
}

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { label: 'Dashboard & Enquiries', href: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Products',              href: '/admin/products',  icon: Package },
  { label: 'Services',              href: '/admin/services',  icon: Wrench },
  { label: 'Projects',              href: '/admin/projects',  icon: FolderKanban },
  { label: 'Careers',               href: '/admin/careers',   icon: Briefcase },
  { label: 'Blogs',                 href: '/admin/blogs',     icon: FileText },
  { label: 'About Us',              href: '/admin/about',     icon: Info },
  { label: 'Footer Content',        href: '/admin/footer',    icon: PanelBottom },
];

const useSafePathname: () => string =
  typeof NextNavigation.usePathname === 'function'
    ? NextNavigation.usePathname
    : () => '';

interface AdminSidebarProps {
  user: User | null;
  open: boolean;
  onClose: () => void;
  onLogout: () => void;
}

export function AdminSidebar({ user, open, onClose, onLogout }: AdminSidebarProps) {
  const pathname = useSafePathname();

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0f172a] text-slate-300">
      {/* Brand Header */}
      <div className="flex items-center justify-between border-b border-[#1e293b] px-5 pt-5 pb-4">
        <Link href="/admin/dashboard" onClick={onClose} className="flex items-center gap-2.5">
          <svg
            className="h-9 w-9 shrink-0"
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
          <div>
            <p className="text-[0.9rem] font-extrabold tracking-[1.4px] text-white">INTAM</p>
            <p className="text-[0.62rem] font-bold uppercase tracking-wider text-brand-400">
              Admin Panel
            </p>
          </div>
        </Link>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close sidebar"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-[#1e293b] hover:text-white lg:hidden"
        >
          <X size={18} />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Admin navigation">
        <p className="px-3 pb-1.5 text-[0.65rem] font-extrabold uppercase tracking-[0.12em] text-slate-500">
          Management
        </p>
        {ADMIN_NAV_ITEMS.map(({ label, href, icon: Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              className={`flex items-center gap-3 rounded-DEFAULT px-3.5 py-2.5 text-[0.84rem] font-semibold transition-colors ${
                active
                  ? 'bg-[#1e3a8a] text-white shadow-sm'
                  : 'text-slate-400 hover:bg-[#1e293b] hover:text-white'
              }`}
            >
              <Icon size={17} className={active ? 'text-brand-300' : 'text-slate-400'} />
              <span>{label}</span>
            </Link>
          );
        })}

        <div className="pt-4">
          <p className="px-3 pb-1.5 text-[0.65rem] font-extrabold uppercase tracking-[0.12em] text-slate-500">
            Public Site
          </p>
          <Link
            href="/"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 rounded-DEFAULT px-3.5 py-2.5 text-[0.84rem] font-semibold text-slate-400 transition-colors hover:bg-[#1e293b] hover:text-white"
          >
            <ExternalLink size={17} />
            <span>View Live Website</span>
          </Link>
        </div>
      </nav>

      {/* Admin Profile & Logout Footer */}
      <div className="border-t border-[#1e293b] p-4">
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-extrabold text-white">
            {user?.firstName?.[0]?.toUpperCase() ?? user?.email?.[0]?.toUpperCase() ?? 'A'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.82rem] font-bold text-slate-100">
              {user?.firstName ? `${user.firstName} ${user.lastName ?? ''}`.trim() : user?.email}
            </p>
            <p className="truncate text-[0.68rem] text-slate-400">{user?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center justify-center gap-2 rounded-DEFAULT bg-[#1e293b] px-3 py-2 text-xs font-bold text-slate-300 transition hover:bg-red-600 hover:text-white"
        >
          <LogOut size={14} />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[250px] lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Backdrop + Sidebar */}
      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[260px] max-w-[82vw] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
