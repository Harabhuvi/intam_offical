'use client';
import { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  Globe,
  EyeOff,
  FileText,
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
import { pagesService } from '@/services/pages.service';
import type { Page } from '@/types';

const RESERVED_SLUGS = new Set(['about', 'footer']);

export interface StructuredBlogContent {
  body: string;
  featuredImage?: string;
  category?: string;
  tags?: string[];
}

export function parseBlogContent(raw?: string): StructuredBlogContent {
  if (!raw) return { body: '' };
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && 'body' in parsed) {
      return {
        body:          String(parsed.body ?? ''),
        featuredImage: parsed.featuredImage ? String(parsed.featuredImage) : undefined,
        category:      parsed.category ? String(parsed.category) : undefined,
        tags:          Array.isArray(parsed.tags) ? parsed.tags.map(String) : undefined,
      };
    }
  } catch {
    // Plain text / markdown content
  }
  return { body: raw };
}

interface BlogFormState {
  title: string;
  slug: string;
  metaTitle: string;
  metaDescription: string;
  category: string;
  tagsText: string;
  featuredImage: string;
  body: string;
  publishImmediately: boolean;
}

const EMPTY_FORM: BlogFormState = {
  title: '',
  slug: '',
  metaTitle: '',
  metaDescription: '',
  category: 'Security & Automation',
  tagsText: '',
  featuredImage: '',
  body: '',
  publishImmediately: true,
};

export default function AdminBlogsPage() {
  const { toasts, showToast, dismissToast } = useToast();

  const [blogs, setBlogs]               = useState<Page[]>([]);
  const [total, setTotal]               = useState(0);
  const [page, setPage]                 = useState(1);
  const [totalPages, setTotalPages]     = useState(1);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState<string | null>(null);
  const [search, setSearch]             = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalOpen, setModalOpen]       = useState(false);
  const [editingId, setEditingId]       = useState<string | null>(null);
  const [form, setForm]                 = useState<BlogFormState>(EMPTY_FORM);
  const [formError, setFormError]       = useState<string | null>(null);
  const [saving, setSaving]             = useState(false);

  const [viewing, setViewing]           = useState<Page | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Page | null>(null);
  const [deleting, setDeleting]         = useState(false);

  const LIMIT = 10;

  const loadBlogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await pagesService.getAll(page, 50, search, statusFilter);
      const allPages = res.data ?? [];
      const blogList = allPages.filter((p) => !RESERVED_SLUGS.has(p.slug));
      setBlogs(blogList);
      setTotal(blogList.length);
      setTotalPages(Math.max(1, Math.ceil(blogList.length / LIMIT)));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load blog posts');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    loadBlogs();
  }, [loadBlogs]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = async (blog: Page) => {
    setEditingId(blog.id);
    setFormError(null);
    setModalOpen(true);
    try {
      const full = await pagesService.getById(blog.id);
      const parsed = parseBlogContent(full.content);
      setForm({
        title:              full.title ?? '',
        slug:               full.slug ?? '',
        metaTitle:          full.metaTitle ?? full.title ?? '',
        metaDescription:    full.metaDescription ?? '',
        category:           parsed.category ?? 'Security & Automation',
        tagsText:           Array.isArray(parsed.tags) ? parsed.tags.join(', ') : '',
        featuredImage:      parsed.featuredImage ?? '',
        body:               parsed.body ?? '',
        publishImmediately: full.status === 'published',
      });
    } catch {
      setForm({
        ...EMPTY_FORM,
        title:     blog.title ?? '',
        slug:      blog.slug ?? '',
        metaTitle: blog.metaTitle ?? '',
      });
    }
  };

  const handleViewDetails = async (blog: Page) => {
    setViewing(blog);
    try {
      const full = await pagesService.getById(blog.id);
      setViewing(full);
    } catch {
      // keep summary
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setFormError('Blog post title is required.');
      return;
    }
    if (RESERVED_SLUGS.has(form.slug.trim().toLowerCase())) {
      setFormError('Slugs "about" and "footer" are reserved for system CMS pages.');
      return;
    }
    setSaving(true);
    setFormError(null);

    const tags = form.tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const structuredContent: StructuredBlogContent = {
      body: form.body,
      ...(form.featuredImage.trim() ? { featuredImage: form.featuredImage.trim() } : {}),
      ...(form.category.trim() ? { category: form.category.trim() } : {}),
      ...(tags.length > 0 ? { tags } : {}),
    };

    const payload: Partial<Page> = {
      title:           form.title.trim(),
      ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
      metaTitle:       form.metaTitle.trim() || form.title.trim(),
      metaDescription: form.metaDescription.trim() || form.body.slice(0, 160),
      content:         JSON.stringify(structuredContent),
    };

    try {
      if (editingId) {
        const updated = await pagesService.update(editingId, payload);
        if (form.publishImmediately && updated.status !== 'published') {
          await pagesService.publish(editingId);
        } else if (!form.publishImmediately && updated.status === 'published') {
          await pagesService.unpublish(editingId);
        }
        showToast('success', `Blog post "${payload.title}" updated.`);
      } else {
        const created = await pagesService.create(payload);
        if (form.publishImmediately && created.id) {
          await pagesService.publish(created.id);
        }
        showToast('success', `Blog post "${payload.title}" created.`);
      }
      setModalOpen(false);
      await loadBlogs();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to save blog post');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (blog: Page) => {
    try {
      if (blog.status === 'published') {
        await pagesService.unpublish(blog.id);
        showToast('success', `"${blog.title}" moved to draft.`);
      } else {
        await pagesService.publish(blog.id);
        showToast('success', `"${blog.title}" published.`);
      }
      await loadBlogs();
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update publish status');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await pagesService.delete(deleteTarget.id);
      showToast('success', `Blog post "${deleteTarget.title}" deleted.`);
      setDeleteTarget(null);
      await loadBlogs();
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Failed to delete blog post');
    } finally {
      setDeleting(false);
    }
  };

  const viewingParsed = parseBlogContent(viewing?.content);

  return (
    <AdminLayout
      title="Blog Management"
      subtitle="Write, edit, and publish articles with featured images, categories, tags, and SEO metadata."
      breadcrumbs={[{ label: 'Blogs' }]}
      actions={
        <Button type="button" size="sm" onClick={openCreateModal}>
          <Plus size={15} /> New Blog Post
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
        placeholder="Search blog posts by title, slug, meta title…"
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
        itemLabel="post"
      />

      {loading ? (
        <LoadingState message="Loading blog posts…" />
      ) : error ? (
        <ErrorState message={error} onRetry={loadBlogs} />
      ) : blogs.length === 0 ? (
        <EmptyState
          title="No blog posts yet"
          description="Create and publish your first article so it appears on the public `/blog` page."
          action={
            <Button type="button" size="sm" onClick={openCreateModal}>
              <Plus size={15} /> Create First Post
            </Button>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full min-w-[700px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[0.7rem] font-extrabold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3.5">Article Title</th>
                <th className="px-4 py-3.5">Slug</th>
                <th className="px-4 py-3.5">SEO Meta Title</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Published Date</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {blogs.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/80">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-brand-100 bg-brand-50 text-brand-600">
                        <FileText size={17} />
                      </span>
                      <span className="font-extrabold text-slate-900">{b.title}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-slate-600">/blog/{b.slug}</td>
                  <td className="px-4 py-3.5 max-w-xs truncate text-slate-600">
                    {b.metaTitle || b.title}
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap text-slate-500">
                    {b.publishedAt
                      ? new Date(b.publishedAt).toLocaleDateString('en-IN')
                      : 'Not published'}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleViewDetails(b)}
                        title="Preview article"
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleTogglePublish(b)}
                        title={b.status === 'published' ? 'Unpublish to Draft' : 'Publish'}
                        className={`rounded-lg border p-1.5 ${
                          b.status === 'published'
                            ? 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        {b.status === 'published' ? <EyeOff size={14} /> : <Globe size={14} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => void openEditModal(b)}
                        title="Edit article"
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(b)}
                        title="Delete article"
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

      {/* ── Create / Edit Blog Modal ────────────────────────────────────── */}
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
            aria-label={editingId ? 'Edit Blog Post' : 'Create New Blog Post'}
            className="relative z-10 max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h3 className="text-base font-extrabold text-slate-900">
              {editingId ? 'Edit Blog Post' : 'Create New Blog Post'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Stored in PostgreSQL via `/api/v1/pages` and rendered on `/blog`.
            </p>

            {formError && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <Input
                  label="Article Title *"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="How to Plan an Enterprise IP Surveillance System"
                  required
                />
                <Input
                  label="Custom URL Slug (optional)"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="enterprise-ip-surveillance-guide"
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <Input
                  label="Category"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="Security & Automation"
                />
                <Input
                  label="Tags (comma-separated)"
                  value={form.tagsText}
                  onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
                  placeholder="CCTV, Biometrics, Smart Building"
                />
              </div>

              <ImageUploader
                label="Featured Cover Image"
                value={form.featuredImage}
                onChange={(url) => setForm({ ...form, featuredImage: url })}
                folder="blogs"
              />

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <Input
                  label="SEO Meta Title"
                  value={form.metaTitle}
                  onChange={(e) => setForm({ ...form, metaTitle: e.target.value })}
                  placeholder="Defaults to article title"
                />
                <Input
                  label="Summary / SEO Meta Description"
                  value={form.metaDescription}
                  onChange={(e) => setForm({ ...form, metaDescription: e.target.value })}
                  placeholder="Short excerpt displayed on the blog card (150-160 chars)"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="blog-article-body" className="text-xs font-bold text-[#344258]">
                  Article Body *
                </label>
                <textarea
                  id="blog-article-body"
                  rows={7}
                  value={form.body}
                  onChange={(e) => setForm({ ...form, body: e.target.value })}
                  placeholder="Write your full article content here…"
                  className="w-full rounded-[9px] border border-[#dce3ed] bg-[#fbfcfe] px-3.5 py-2.5 text-xs leading-relaxed text-gray-900 outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-600/10"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-800">
                <input
                  type="checkbox"
                  checked={form.publishImmediately}
                  onChange={(e) => setForm({ ...form, publishImmediately: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                <span>Publish immediately (visible on public `/blog` page)</span>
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
                  {editingId ? 'Save Changes' : 'Save Article'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── View Blog Article Modal ─────────────────────────────────────── */}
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
            className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">{viewing.title}</h3>
                <p className="font-mono text-xs text-slate-500">/blog/{viewing.slug}</p>
              </div>
              <StatusBadge status={viewing.status} />
            </div>

            {viewingParsed.featuredImage && (
              <img
                src={viewingParsed.featuredImage}
                alt={viewing.title}
                className="mt-4 h-48 w-full rounded-xl border border-slate-200 object-cover"
              />
            )}

            <div className="mt-4 space-y-3 text-xs">
              {viewing.metaDescription && (
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="font-bold text-slate-500">Summary / Meta Description</p>
                  <p className="mt-0.5 text-slate-700">{viewing.metaDescription}</p>
                </div>
              )}
              <div>
                <p className="font-bold text-slate-500">Article Content</p>
                <p className="mt-1 whitespace-pre-wrap leading-relaxed text-slate-800">
                  {viewingParsed.body || 'No content loaded.'}
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setViewing(null)}>
                Close
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const b = viewing;
                  setViewing(null);
                  void openEditModal(b);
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
        title="Delete Blog Post"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}"?`}
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
