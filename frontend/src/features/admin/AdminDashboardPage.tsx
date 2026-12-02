'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  RefreshCw,
  Eye,
  Check,
  CheckCheck,
  Archive,
  Trash2,
  Package,
  Wrench,
  FolderKanban,
  Briefcase,
  FileText,
  Info,
  PanelBottom,
  ArrowUpRight,
  Mail,
} from 'lucide-react';
import {
  AdminLayout,
  SearchBar,
  Pagination,
  ConfirmationDialog,
  LoadingState,
  EmptyState,
  ErrorState,
  StatusBadge,
  ToastContainer,
  useToast,
} from '@/components/admin';
import { Button } from '@/components/ui';
import { adminService } from '@/services/admin.service';
import { enquiriesService } from '@/services/enquiries.service';
import type { DashboardStats, Enquiry } from '@/types';

const QUICK_MODULES = [
  { label: 'Products',       href: '/admin/products', icon: Package,      desc: 'Manage catalog, features & images' },
  { label: 'Services',       href: '/admin/services', icon: Wrench,       desc: 'Manage service offerings & icons' },
  { label: 'Projects',       href: '/admin/projects', icon: FolderKanban, desc: 'Manage portfolio & featured projects' },
  { label: 'Careers',        href: '/admin/careers',  icon: Briefcase,    desc: 'Post, edit, close & reopen jobs' },
  { label: 'Blogs',          href: '/admin/blogs',    icon: FileText,     desc: 'Publish articles & SEO metadata' },
  { label: 'About Us',       href: '/admin/about',    icon: Info,         desc: 'Edit company story, values & team' },
  { label: 'Footer Content', href: '/admin/footer',   icon: PanelBottom,  desc: 'Edit contact details & footer links' },
];

export default function AdminDashboardPage() {
  const { toasts, showToast, dismissToast } = useToast();

  const [stats, setStats]                     = useState<DashboardStats | null>(null);
  const [enquiries, setEnquiries]             = useState<Enquiry[]>([]);
  const [total, setTotal]                     = useState(0);
  const [page, setPage]                       = useState(1);
  const [totalPages, setTotalPages]           = useState(1);
  const [loading, setLoading]                 = useState(true);
  const [error, setError]                     = useState<string | null>(null);
  const [filter, setFilter]                   = useState<string>('all');
  const [search, setSearch]                   = useState('');
  const [selectedEnquiry, setSelectedEnquiry] = useState<Enquiry | null>(null);
  const [detailLoading, setDetailLoading]     = useState(false);
  const [deleteTarget, setDeleteTarget]       = useState<Enquiry | null>(null);
  const [deleting, setDeleting]               = useState(false);

  const LIMIT = 10;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, enqRes] = await Promise.all([
        adminService.getStats().catch(() => null),
        enquiriesService.getAll(page, LIMIT, search, filter),
      ]);
      if (statsRes) setStats(statsRes);
      setEnquiries(enqRes.data ?? []);
      setTotal(enqRes.total ?? enqRes.data?.length ?? 0);
      setTotalPages(enqRes.totalPages ?? 1);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, [page, search, filter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleViewEnquiry = async (enquiry: Enquiry) => {
    setSelectedEnquiry(enquiry);
    if (!enquiry.id) return;
    setDetailLoading(true);
    try {
      const full = await enquiriesService.getById(enquiry.id);
      setSelectedEnquiry(full);
    } catch {
      // fallback to list row
    } finally {
      setDetailLoading(false);
    }
  };

  const handleStatusAction = async (
    id: string | undefined,
    action: 'read' | 'replied' | 'archive',
  ) => {
    if (!id) return;
    try {
      if (action === 'read') await enquiriesService.markRead(id);
      if (action === 'replied') await enquiriesService.markReplied(id);
      if (action === 'archive') await enquiriesService.archive(id);
      showToast('success', `Enquiry marked as ${action}.`);
      await loadData();
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update enquiry');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget?.id) return;
    setDeleting(true);
    try {
      await enquiriesService.delete(deleteTarget.id);
      showToast('success', `Deleted enquiry from "${deleteTarget.name}".`);
      setDeleteTarget(null);
      await loadData();
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Failed to delete enquiry');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminLayout
      title="Admin Dashboard"
      subtitle="Platform metrics, quick module navigation, and customer enquiry triage."
      breadcrumbs={[{ label: 'Dashboard' }]}
      actions={
        <Button type="button" variant="secondary" size="sm" onClick={loadData}>
          <RefreshCw size={14} /> Refresh
        </Button>
      }
    >
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {/* ── Platform Metrics Grid ───────────────────────────────────────── */}
      <div className="mb-6 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <div className="rounded-xl border-l-4 border-l-brand-600 bg-white p-4 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Total Enquiries
          </p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">
            {stats?.enquiries ?? total}
          </p>
          <p className="mt-0.5 text-xs font-semibold text-amber-600">
            {stats?.newEnquiries ?? 0} unread / new
          </p>
        </div>

        <div className="rounded-xl border-l-4 border-l-emerald-500 bg-white p-4 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Products &amp; Services
          </p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">
            {(stats?.products ?? 0) + (stats?.services ?? 0)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {stats?.products ?? 0} products · {stats?.services ?? 0} services
          </p>
        </div>

        <div className="rounded-xl border-l-4 border-l-sky-500 bg-white p-4 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Projects &amp; Pages
          </p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">
            {(stats?.projects ?? 0) + (stats?.pages ?? 0)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {stats?.projects ?? 0} projects · {stats?.pages ?? 0} CMS pages
          </p>
        </div>

        <div className="rounded-xl border-l-4 border-l-indigo-500 bg-white p-4 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Careers &amp; Users
          </p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">
            {stats?.openCareers ?? 0} Open Jobs
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {stats?.activeUsers ?? 1} active users
          </p>
        </div>
      </div>

      {/* ── Quick Module Navigation Cards ───────────────────────────────── */}
      <div className="mb-8">
        <h2 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-slate-500">
          Content &amp; Catalog Modules
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_MODULES.map(({ label, href, icon: Icon, desc }) => (
            <Link
              key={href}
              href={href}
              className="group flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md-soft"
            >
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-600 group-hover:text-white">
                  <Icon size={18} />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 group-hover:text-brand-600">
                    {label}
                  </h3>
                  <p className="mt-0.5 text-xs leading-snug text-slate-500">{desc}</p>
                </div>
              </div>
              <ArrowUpRight
                size={15}
                className="shrink-0 text-slate-400 transition group-hover:text-brand-600"
              />
            </Link>
          ))}
        </div>
      </div>

      {/* ── Customer Enquiries Triage Section ───────────────────────────── */}
      <div>
        <h2 className="mb-3 text-sm font-extrabold text-slate-900">Customer Enquiries Inbox</h2>

        <SearchBar
          search={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder="Search enquiries by name, email, subject…"
          filters={[
            { label: 'All', value: 'all' },
            { label: 'New', value: 'new' },
            { label: 'Read', value: 'read' },
            { label: 'Replied', value: 'replied' },
            { label: 'Archived', value: 'archived' },
          ]}
          activeFilter={filter}
          onFilterChange={(val) => {
            setFilter(val);
            setPage(1);
          }}
          totalCount={total}
          itemLabel="enquiry"
        />

        {loading ? (
          <LoadingState message="Loading customer enquiries…" />
        ) : error ? (
          <ErrorState message={error} onRetry={loadData} />
        ) : enquiries.length === 0 ? (
          <EmptyState
            title="No enquiries match your filter"
            description="Incoming contact form submissions from the public website will appear here."
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[0.7rem] font-extrabold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3.5">Customer</th>
                  <th className="px-4 py-3.5">Subject &amp; Service</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Received</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {enquiries.map((q) => (
                  <tr key={q.id ?? q.email} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-extrabold text-slate-900">{q.name}</p>
                      <p className="text-brand-600">{q.email}</p>
                      {q.phone && <p className="text-slate-500">📞 {q.phone}</p>}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <p className="max-w-xs font-bold text-slate-800">{q.subject}</p>
                      {q.serviceType && (
                        <span className="mt-1 inline-block rounded bg-slate-100 px-2 py-0.5 text-[0.68rem] font-semibold text-slate-600">
                          {q.serviceType}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <StatusBadge status={q.status ?? 'new'} />
                    </td>
                    <td className="px-4 py-3.5 align-top whitespace-nowrap text-slate-500">
                      {q.createdAt
                        ? new Date(q.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })
                        : '—'}
                    </td>
                    <td className="px-4 py-3.5 align-top text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleViewEnquiry(q)}
                          title="View full enquiry"
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600"
                        >
                          <Eye size={14} />
                        </button>
                        {q.status === 'new' && (
                          <button
                            type="button"
                            onClick={() => handleStatusAction(q.id, 'read')}
                            title="Mark as Read"
                            className="rounded-lg border border-blue-200 bg-blue-50 p-1.5 text-blue-700 hover:bg-blue-100"
                          >
                            <Check size={14} />
                          </button>
                        )}
                        {q.status !== 'replied' && (
                          <button
                            type="button"
                            onClick={() => handleStatusAction(q.id, 'replied')}
                            title="Mark as Replied"
                            className="rounded-lg border border-emerald-200 bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                          >
                            <CheckCheck size={14} />
                          </button>
                        )}
                        {q.status !== 'archived' && (
                          <button
                            type="button"
                            onClick={() => handleStatusAction(q.id, 'archive')}
                            title="Archive"
                            className="rounded-lg border border-slate-200 bg-slate-100 p-1.5 text-slate-600 hover:bg-slate-200"
                          >
                            <Archive size={14} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(q)}
                          title="Delete enquiry"
                          className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={page}
          totalPages={totalPages}
          total={total}
          limit={LIMIT}
          onPageChange={setPage}
        />
      </div>

      {/* ── Enquiry Detail Modal ────────────────────────────────────────── */}
      {selectedEnquiry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close modal"
            onClick={() => setSelectedEnquiry(null)}
            className="fixed inset-0 cursor-default bg-slate-950/60 backdrop-blur-xs"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Enquiry Detail"
            className="relative z-10 w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3.5">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Enquiry Detail</h3>
                <p className="text-xs text-slate-500">{selectedEnquiry.subject}</p>
              </div>
              <StatusBadge status={selectedEnquiry.status ?? 'new'} />
            </div>

            <div className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="font-bold text-slate-500">Customer Name</span>
                <span className="font-extrabold text-slate-900">{selectedEnquiry.name}</span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="font-bold text-slate-500">Email</span>
                <a
                  href={`mailto:${selectedEnquiry.email}`}
                  className="font-bold text-brand-600 hover:underline"
                >
                  {selectedEnquiry.email}
                </a>
              </div>
              {selectedEnquiry.phone && (
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span className="font-bold text-slate-500">Phone</span>
                  <a
                    href={`tel:${selectedEnquiry.phone}`}
                    className="font-bold text-brand-600 hover:underline"
                  >
                    {selectedEnquiry.phone}
                  </a>
                </div>
              )}
              {selectedEnquiry.serviceType && (
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span className="font-bold text-slate-500">Service Interest</span>
                  <span className="font-semibold text-slate-800">{selectedEnquiry.serviceType}</span>
                </div>
              )}

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="mb-1 text-[0.68rem] font-extrabold uppercase tracking-wider text-slate-500">
                  Message
                </p>
                {detailLoading ? (
                  <p className="text-slate-400">Loading full message…</p>
                ) : (
                  <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-800">
                    {selectedEnquiry.message || 'No message body provided.'}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSelectedEnquiry(null)}
              >
                Close
              </Button>
              <Button type="button" variant="secondary" size="sm" asChild>
                <a
                  href={`mailto:${selectedEnquiry.email}?subject=Re: ${encodeURIComponent(
                    selectedEnquiry.subject || '',
                  )}`}
                >
                  <Mail size={14} /> Reply via Email
                </a>
              </Button>
              {selectedEnquiry.status !== 'replied' && (
                <Button
                  type="button"
                  size="sm"
                  onClick={async () => {
                    await handleStatusAction(selectedEnquiry.id, 'replied');
                    setSelectedEnquiry(null);
                  }}
                >
                  <CheckCheck size={14} /> Mark Replied
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmationDialog
        open={!!deleteTarget}
        title="Delete Enquiry"
        message={`Are you sure you want to permanently delete the enquiry from "${deleteTarget?.name}"?`}
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
