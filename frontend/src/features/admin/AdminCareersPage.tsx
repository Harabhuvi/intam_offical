'use client';
import { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  Lock,
  Unlock,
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
import { Button, Input } from '@/components/ui';
import { careersService } from '@/services/careers.service';
import type { CareerPost } from '@/types';

interface CareerFormState {
  title: string;
  department: string;
  location: string;
  type: 'full-time' | 'part-time' | 'contract' | 'remote';
  salary: string;
  description: string;
  requirementsText: string;
  isRemote: boolean;
}

const EMPTY_FORM: CareerFormState = {
  title: '',
  department: 'Engineering',
  location: 'Coimbatore, Tamil Nadu',
  type: 'full-time',
  salary: '',
  description: '',
  requirementsText: '',
  isRemote: false,
};

export default function AdminCareersPage() {
  const { toasts, showToast, dismissToast } = useToast();

  const [careers, setCareers]           = useState<CareerPost[]>([]);
  const [total, setTotal]               = useState(0);
  const [page, setPage]                 = useState(1);
  const [totalPages, setTotalPages]     = useState(1);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState<string | null>(null);
  const [search, setSearch]             = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalOpen, setModalOpen]       = useState(false);
  const [editingId, setEditingId]       = useState<string | null>(null);
  const [form, setForm]                 = useState<CareerFormState>(EMPTY_FORM);
  const [formError, setFormError]       = useState<string | null>(null);
  const [saving, setSaving]             = useState(false);

  const [viewing, setViewing]           = useState<CareerPost | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CareerPost | null>(null);
  const [deleting, setDeleting]         = useState(false);

  const LIMIT = 10;

  const loadCareers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await careersService.getAll(page, LIMIT, search, statusFilter);
      setCareers(res.data ?? []);
      setTotal(res.total ?? res.data?.length ?? 0);
      setTotalPages(res.totalPages ?? 1);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load career postings');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    loadCareers();
  }, [loadCareers]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = async (career: CareerPost) => {
    setEditingId(career.id);
    setFormError(null);
    setModalOpen(true);
    try {
      const full = await careersService.getById(career.id);
      setForm({
        title:            full.title ?? '',
        department:       full.department ?? '',
        location:         full.location ?? '',
        type:             full.type ?? 'full-time',
        salary:           full.salary ?? '',
        description:      full.description ?? '',
        requirementsText: Array.isArray(full.requirements) ? full.requirements.join('\n') : '',
        isRemote:         Boolean(full.isRemote),
      });
    } catch {
      setForm({
        title:            career.title ?? '',
        department:       career.department ?? '',
        location:         career.location ?? '',
        type:             career.type ?? 'full-time',
        salary:           career.salary ?? '',
        description:      career.description ?? '',
        requirementsText: Array.isArray(career.requirements) ? career.requirements.join('\n') : '',
        isRemote:         Boolean(career.isRemote),
      });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.department.trim() || !form.location.trim()) {
      setFormError('Job title, department, and location are required.');
      return;
    }
    setSaving(true);
    setFormError(null);

    const requirements = form.requirementsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: Partial<CareerPost> = {
      title:      form.title.trim(),
      department: form.department.trim(),
      location:   form.location.trim(),
      type:       form.type,
      ...(form.salary.trim() ? { salary: form.salary.trim() } : {}),
      ...(form.description.trim() ? { description: form.description.trim() } : {}),
      requirements,
      isRemote:   form.isRemote,
    };

    try {
      if (editingId) {
        await careersService.update(editingId, payload);
        showToast('success', `Job posting "${payload.title}" updated.`);
      } else {
        await careersService.create(payload);
        showToast('success', `Job posting "${payload.title}" created.`);
      }
      setModalOpen(false);
      await loadCareers();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to save job posting');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleOpenClose = async (career: CareerPost) => {
    try {
      if (career.status === 'active') {
        await careersService.close(career.id);
        showToast('success', `"${career.title}" closed.`);
      } else {
        await careersService.reopen(career.id);
        showToast('success', `"${career.title}" reopened.`);
      }
      await loadCareers();
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update job status');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await careersService.delete(deleteTarget.id);
      showToast('success', `Job posting "${deleteTarget.title}" deleted.`);
      setDeleteTarget(null);
      await loadCareers();
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Failed to delete job posting');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminLayout
      title="Careers Management"
      subtitle="Post job openings, manage requirements, and close or reopen positions."
      breadcrumbs={[{ label: 'Careers' }]}
      actions={
        <Button type="button" size="sm" onClick={openCreateModal}>
          <Plus size={15} /> Post Job Opening
        </Button>
      }
    >
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <SearchBar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        placeholder="Search jobs by title, department, location…"
        filters={[
          { label: 'All', value: 'all' },
          { label: 'Active (Open)', value: 'active' },
          { label: 'Closed', value: 'closed' },
        ]}
        activeFilter={statusFilter}
        onFilterChange={(val) => {
          setStatusFilter(val);
          setPage(1);
        }}
        totalCount={total}
        itemLabel="job"
      />

      {loading ? (
        <LoadingState message="Loading career postings…" />
      ) : error ? (
        <ErrorState message={error} onRetry={loadCareers} />
      ) : careers.length === 0 ? (
        <EmptyState
          title="No job openings found"
          description="Create a job posting so candidates can view and apply on `/careers`."
          action={
            <Button type="button" size="sm" onClick={openCreateModal}>
              <Plus size={15} /> Post Job Opening
            </Button>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full min-w-[740px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[0.7rem] font-extrabold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3.5">Role Title</th>
                <th className="px-4 py-3.5">Department</th>
                <th className="px-4 py-3.5">Location</th>
                <th className="px-4 py-3.5">Type</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {careers.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/80">
                  <td className="px-4 py-3.5">
                    <p className="font-extrabold text-slate-900">{c.title}</p>
                    {c.salary && <p className="text-slate-500">💰 {c.salary}</p>}
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-slate-700">{c.department}</td>
                  <td className="px-4 py-3.5 text-slate-600">
                    {c.location}
                    {c.isRemote && (
                      <span className="ml-1.5 rounded bg-sky-50 px-1.5 py-0.5 text-[0.65rem] font-bold text-sky-700">
                        Remote OK
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 font-bold uppercase text-brand-600">
                    {c.type.replace('-', ' ')}
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setViewing(c)}
                        title="View details"
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleOpenClose(c)}
                        title={c.status === 'active' ? 'Close Posting' : 'Reopen Posting'}
                        className={`rounded-lg border p-1.5 ${
                          c.status === 'active'
                            ? 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        {c.status === 'active' ? <Lock size={14} /> : <Unlock size={14} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => void openEditModal(c)}
                        title="Edit job posting"
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(c)}
                        title="Delete job posting"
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

      {/* ── Create / Edit Career Modal ──────────────────────────────────── */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close modal"
            onClick={() => !saving && setModalOpen(false)}
            className="fixed inset-0 cursor-default bg-slate-950/60 backdrop-blur-xs"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editingId ? 'Edit Job Opening' : 'Post New Job Opening'}
            className="relative z-10 max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h3 className="text-base font-extrabold text-slate-900">
              {editingId ? 'Edit Job Opening' : 'Post New Job Opening'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Active job postings appear immediately on `/careers`.
            </p>

            {formError && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <Input
                  label="Job Title *"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Senior Security Systems Engineer"
                  required
                />
                <Input
                  label="Department *"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  placeholder="Engineering / Field Operations"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <Input
                  label="Location *"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="Coimbatore, Tamil Nadu"
                  required
                />
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="career-employment-type" className="text-xs font-bold text-[#344258]">
                    Employment Type *
                  </label>
                  <select
                    id="career-employment-type"
                    value={form.type}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        type: e.target.value as CareerFormState['type'],
                      })
                    }
                    className="w-full rounded-[9px] border border-[#dce3ed] bg-[#fbfcfe] px-3 py-2.5 text-xs font-semibold text-gray-900 outline-none focus:border-brand-500 focus:bg-white"
                  >
                    <option value="full-time">Full-Time</option>
                    <option value="part-time">Part-Time</option>
                    <option value="contract">Contract</option>
                    <option value="remote">Remote</option>
                  </select>
                </div>
                <Input
                  label="Salary Range (optional)"
                  value={form.salary}
                  onChange={(e) => setForm({ ...form, salary: e.target.value })}
                  placeholder="₹8L – ₹14L PA"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="career-role-description" className="text-xs font-bold text-[#344258]">
                  Role Description
                </label>
                <textarea
                  id="career-role-description"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Summary of responsibilities, day-to-day work, and team impact…"
                  className="w-full rounded-[9px] border border-[#dce3ed] bg-[#fbfcfe] px-3.5 py-2.5 text-xs text-gray-900 outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-600/10"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="career-requirements" className="text-xs font-bold text-[#344258]">
                  Requirements (one per line)
                </label>
                <textarea
                  id="career-requirements"
                  rows={4}
                  value={form.requirementsText}
                  onChange={(e) => setForm({ ...form, requirementsText: e.target.value })}
                  placeholder={'3+ years experience with IP CCTV & Access Control\nStrong networking (VLAN, PoE+) knowledge'}
                  className="w-full rounded-[9px] border border-[#dce3ed] bg-[#fbfcfe] px-3.5 py-2.5 text-xs text-gray-900 outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-600/10"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-800">
                <input
                  type="checkbox"
                  checked={form.isRemote}
                  onChange={(e) => setForm({ ...form, isRemote: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                <span>Remote work option available</span>
              </label>

              <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" loading={saving}>
                  {editingId ? 'Save Changes' : 'Publish Job'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── View Career Details Modal ───────────────────────────────────── */}
      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close modal"
            onClick={() => setViewing(null)}
            className="fixed inset-0 cursor-default bg-slate-950/60 backdrop-blur-xs"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={viewing.title}
            className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">{viewing.title}</h3>
                <p className="text-xs font-semibold text-slate-500">
                  {viewing.department} · {viewing.location} · {viewing.type}
                </p>
              </div>
              <StatusBadge status={viewing.status} />
            </div>

            <div className="mt-4 space-y-3 text-xs">
              {viewing.salary && (
                <div>
                  <p className="font-bold text-slate-500">Compensation</p>
                  <p className="mt-0.5 font-extrabold text-slate-900">{viewing.salary}</p>
                </div>
              )}
              {viewing.description && (
                <div>
                  <p className="font-bold text-slate-500">Description</p>
                  <p className="mt-0.5 whitespace-pre-wrap leading-relaxed text-slate-700">
                    {viewing.description}
                  </p>
                </div>
              )}
              {viewing.requirements && viewing.requirements.length > 0 && (
                <div>
                  <p className="font-bold text-slate-500">Requirements</p>
                  <ul className="mt-1 space-y-1">
                    {viewing.requirements.map((r, i) => (
                      <li key={i} className="flex items-center gap-2 text-slate-700">
                        <span className="font-bold text-brand-600">•</span> {r}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setViewing(null)}>
                Close
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const c = viewing;
                  setViewing(null);
                  void openEditModal(c);
                }}
              >
                <Pencil size={14} /> Edit
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmationDialog
        open={!!deleteTarget}
        title="Delete Job Posting"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}"?`}
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
