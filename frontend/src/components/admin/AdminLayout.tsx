'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { ProtectedAdminRoute } from './ProtectedAdminRoute';
import { AdminSidebar } from './AdminSidebar';
import { AdminHeader } from './AdminHeader';

interface AdminLayoutProps {
  title: string;
  subtitle?: string;
  breadcrumbs?: Array<{ label: string; href?: string }>;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function AdminLayout({
  title,
  subtitle,
  breadcrumbs,
  actions,
  children,
}: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const router = useRouter();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    router.replace('/admin');
  };

  return (
    <ProtectedAdminRoute>
      <div className="min-h-screen bg-[#f1f5f9]">
        <AdminSidebar
          user={user}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onLogout={handleLogout}
        />

        <div className="flex min-h-screen flex-col lg:pl-[250px]">
          <AdminHeader
            title={title}
            subtitle={subtitle}
            breadcrumbs={breadcrumbs}
            user={user}
            onOpenSidebar={() => setSidebarOpen(true)}
            onLogout={handleLogout}
            actions={actions}
          />

          <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </ProtectedAdminRoute>
  );
}
