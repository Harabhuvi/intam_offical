'use client';
import { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  Globe,
  EyeOff,
  Star,
  FolderKanban,
} from 'lucide-react';
import {
  AdminLayout,
  SearchBar,
  Pagination,
  ConfirmationDialog,
  ImageUploader,
  LoadingState,
  EmptyState,
  ErrorState,
  StatusBadge,
  ToastContainer,
  useToast,
} from '@/components/admin';
import { Button, Input } from '@/components/ui';
import { projectsService } from '@/services/projects.service';
import type { Project } from '@/types';

interface ProjectFormState {
  title: string;
  slug: string;
  client: string;
  description: string;
  technologiesText: string;
  imageUrl: string;
  startDate: string;
  endDate: string;
  isFeatured: boolean;
}

const EMPTY_FORM: ProjectFormState = {
  title: '',
  slug: '',
  client: '',
  description: '',
  technologiesText: '',
  imageUrl: '',
  startDate: '',
  endDate: '',
  isFeatured: false,
};

export default function AdminProjectsPage() {
  const { toasts, showToast, dismissToast } = useToast();

  const [projects, setProjects]         = useState<Project[]>([]);
  const [total, setTotal]               = useState(0);
  const [page, setPage]                 = useState(1);
  const [totalPages, setTotalPages]     = useState(1);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState<string | null>(null);
  const [search, setSearch]             = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalOpen, setModalOpen]       = useState(false);
  const [editingId, setEditingId]       = useState<string | null>(null);
  const [form, setForm]                 = useState<ProjectFormState>(EMPTY_FORM);
  const [formError, setFormError]       = useState<string | null>(null);
  const [saving, setSaving]             = useState(false);

  const [viewing, setViewing]           = useState<Project | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [deleting, setDeleting]         = useState(false);

  const LIMIT = 10;

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await projectsService.getAll(page, LIMIT, search, statusFilter);
      setProjects(res.data ?? []);
      setTotal(res.total ?? res.data?.length ?? 0);
      setTotalPages(res.totalPages ?? 1);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load projects');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = async (project: Project) => {
    setEditingId(project.id);
    setFormError(null);
    setModalOpen(true);
    try {
      const full = await projectsService.getById(project.id);
      setForm({
        title:            full.title ?? '',
        slug:             full.slug ?? '',
        client:           full.client ?? '',
        description:      full.description ?? '',
        technologiesText: Array.isArray(full.technologies) ? full.technologies.join(', ') : '',
        imageUrl:         full.imageUrl ?? '',
        startDate:        full.startDate ? String(full.startDate).slice(0, 10) : '',
        endDate:          full.endDate ? String(full.endDate).slice(0, 10) : '',
        isFeatured:       Boolean(full.isFeatured),
      });
    } catch {
      setForm({
        title:            project.title ?? '',
        slug:             project.slug ?? '',
        client:           project.client ?? '',
        description:      project.description ?? '',
        technologiesText: Array.isArray(project.technologies) ? project.technologies.join(', ') : '',
        imageUrl:         project.imageUrl ?? '',
        startDate:        project.startDate ? String(project.startDate).slice(0, 10) : '',
        endDate:          project.endDate ? String(project.endDate).slice(0, 10) : '',
        isFeatured:       Boolean(project.isFeatured),
      });
    }
  };

  const handleViewDetails = async (project: Project) => {
    setViewing(project);
    try {
      const full = await projectsService.getById(project.id);
      setViewing(full);
    } catch {
      // keep summary
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setFormError('Project title is required.');
      return;
    }
    setSaving(true);
    setFormError(null);

    const technologies = form.technologiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: Partial<Project> = {
      title: form.title.trim(),
      ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
      ...(form.client.trim() ? { client: form.client.trim() } : {}),
      ...(form.description.trim() ? { description: form.description.trim() } : {}),
      technologies,
      ...(form.imageUrl.trim() ? { imageUrl: form.imageUrl.trim() } : {}),
      ...(form.startDate ? { startDate: new Date(form.startDate).toISOString() } : {}),
      ...(form.endDate ? { endDate: new Date(form.endDate).toISOString() } : {}),
      isFeatured: form.isFeatured,
    };

    try {
      if (editingId) {
        await projectsService.update(editingId, payload);
        showToast('success', `Project "${payload.title}" updated.`);
      } else {
        await projectsService.create(payload);
        showToast('success', `Project "${payload.title}" created.`);
      }
      setModalOpen(false);
      await loadProjects();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to save project');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (project: Project) => {
    try {
      if (project.status === 'published') {
        await projectsService.unpublish(project.id);
        showToast('success', `"${project.title}" moved to draft.`);
      } else {
        await projectsService.publish(project.id);
        showToast('success', `"${project.title}" published.`);
      }
      await loadProjects();
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update publish status');
    }
  };

  const handleToggleFeatured = async (project: Project) => {
    try {
      await projectsService.update(project.id, { isFeatured: !project.isFeatured });
      showToast(
        'success',
        `"${project.title}" ${!project.isFeatured ? 'marked as featured' : 'removed from featured'}.`,
      );
      await loadProjects();
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Failed to toggle featured flag');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await projectsService.delete(deleteTarget.id);
      showToast('success', `Project "${deleteTarget.title}" deleted.`);
      setDeleteTarget(null);
      await loadProjects();
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Failed to delete project');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminLayout
      title="Project Management"
      subtitle="Manage portfolio projects, featured homepage showcases, and publish status."
      breadcrumbs={[{ label: 'Projects' }]}
      actions={
        <Button type="button" size="sm" onClick={openCreateModal}>
          <Plus size={15} /> Add Project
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
        placeholder="Search projects by title, slug, client…"
        filters={[
          { label: 'All', value: 'all' },
          { label: 'Published', value: 'published' },
          { label: 'Draft', value: 'draft' },
        ]}
        activeFilter={statusFilter}
        onFilterChange={(val) => {
          setStatusFilter(val);
          setPage(1);
        }}
        totalCount={total}
        itemLabel="project"
      />

      {loading ? (
        <LoadingState message="Loading projects…" />
      ) : error ? (
        <ErrorState message={error} onRetry={loadProjects} />
      ) : projects.length === 0 ? (
        <EmptyState
          title="No projects found"
          description="Add your first portfolio project and publish/feature it for the homepage."
          action={
            <Button type="button" size="sm" onClick={openCreateModal}>
              <Plus size={15} /> Add Project
            </Button>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[0.7rem] font-extrabold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3.5">Project</th>
                <th className="px-4 py-3.5">Client</th>
                <th className="px-4 py-3.5">Featured</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Timeline</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {projects.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/80">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      {p.imageUrl ? (
                        <img
                          src={p.imageUrl}
                          alt={p.title}
                          className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 bg-slate-50 object-cover"
                        />
                      ) : (
                        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-brand-100 bg-brand-50 text-brand-600">
                          <FolderKanban size={18} />
                        </div>
                      )}
                      <div>
                        <p className="font-extrabold text-slate-900">{p.title}</p>
                        <p className="font-mono text-[0.7rem] text-slate-400">/{p.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-slate-700">{p.client || '—'}</td>
                  <td className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleToggleFeatured(p)}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[0.7rem] font-bold transition ${
                        p.isFeatured
                          ? 'border-amber-200 bg-amber-50 text-amber-700'
                          : 'border-slate-200 bg-slate-50 text-slate-400 hover:text-slate-700'
                      }`}
                    >
                      <Star size={12} className={p.isFeatured ? 'fill-amber-400 text-amber-500' : ''} />
                      {p.isFeatured ? 'Featured' : 'Standard'}
                    </button>
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap text-slate-500">
                    {p.startDate ? String(p.startDate).slice(0, 10) : '—'}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleViewDetails(p)}
                        title="View details"
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleTogglePublish(p)}
                        title={p.status === 'published' ? 'Unpublish to Draft' : 'Publish'}
                        className={`rounded-lg border p-1.5 ${
                          p.status === 'published'
                            ? 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        {p.status === 'published' ? <EyeOff size={14} /> : <Globe size={14} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => void openEditModal(p)}
                        title="Edit project"
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        title="Delete project"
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

      {/* ── Create / Edit Project Modal ─────────────────────────────────── */}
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
            aria-label={editingId ? 'Edit Project' : 'Add New Project'}
            className="relative z-10 max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h3 className="text-base font-extrabold text-slate-900">
              {editingId ? 'Edit Project' : 'Add New Project'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Published &amp; featured projects appear on the Home page and `/projects`.
            </p>

            {formError && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <Input
                  label="Project Title *"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Campus Biometric & CCTV Integration"
                  required
                />
                <Input
                  label="Client / Organization"
                  value={form.client}
                  onChange={(e) => setForm({ ...form, client: e.target.value })}
                  placeholder="Apex Industrial Park"
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <Input
                  label="Custom Slug (optional)"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="campus-biometric-cctv"
                />
                <Input
                  label="Start Date"
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                />
                <Input
                  label="End Date"
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                />
              </div>

              <ImageUploader
                label="Project Cover Image"
                value={form.imageUrl}
                onChange={(url) => setForm({ ...form, imageUrl: url })}
                folder="projects"
              />

              <Input
                label="Technologies / Systems Used (comma-separated)"
                value={form.technologiesText}
                onChange={(e) => setForm({ ...form, technologiesText: e.target.value })}
                placeholder="CCTV, Biometric Access, PoE Networking, Fire Safety"
              />

              <div className="flex flex-col gap-1.5">
                <label htmlFor="project-description" className="text-xs font-bold text-[#344258]">
                  Project Description
                </label>
                <textarea
                  id="project-description"
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe the project challenge, system architecture, and outcome…"
                  className="w-full rounded-[9px] border border-[#dce3ed] bg-[#fbfcfe] px-3.5 py-2.5 text-xs text-gray-900 outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-600/10"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-800">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                <span>Feature this project on the Home page showcase</span>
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
                  {editingId ? 'Save Changes' : 'Create Project'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── View Project Modal ──────────────────────────────────────────── */}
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
                {viewing.client && (
                  <p className="text-xs font-bold text-brand-600">Client: {viewing.client}</p>
                )}
              </div>
              <StatusBadge status={viewing.status} />
            </div>

            {viewing.imageUrl && (
              <img
                src={viewing.imageUrl}
                alt={viewing.title}
                className="mt-4 h-48 w-full rounded-xl border border-slate-200 object-cover"
              />
            )}

            <div className="mt-4 space-y-3 text-xs">
              {viewing.description && (
                <div>
                  <p className="font-bold text-slate-500">Description</p>
                  <p className="mt-0.5 whitespace-pre-wrap leading-relaxed text-slate-700">
                    {viewing.description}
                  </p>
                </div>
              )}
              {viewing.technologies && viewing.technologies.length > 0 && (
                <div>
                  <p className="font-bold text-slate-500">Technologies</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {viewing.technologies.map((t) => (
                      <span
                        key={t}
                        className="rounded-md border border-brand-100 bg-brand-50 px-2.5 py-0.5 font-semibold text-brand-700"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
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
                  const p = viewing;
                  setViewing(null);
                  void openEditModal(p);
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
        title="Delete Project"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}"?`}
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
