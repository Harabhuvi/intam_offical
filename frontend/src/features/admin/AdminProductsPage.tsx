'use client';
import { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  Globe,
  EyeOff,
  Box,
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
import { productsService } from '@/services/products.service';
import type { Product } from '@/types';

interface ProductFormState {
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  featuresText: string;
  imageUrl: string;
  sortOrder: number;
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  slug: '',
  shortDescription: '',
  description: '',
  featuresText: '',
  imageUrl: '',
  sortOrder: 0,
};

export default function AdminProductsPage() {
  const { toasts, showToast, dismissToast } = useToast();

  const [products, setProducts]         = useState<Product[]>([]);
  const [total, setTotal]               = useState(0);
  const [page, setPage]                 = useState(1);
  const [totalPages, setTotalPages]     = useState(1);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState<string | null>(null);
  const [search, setSearch]             = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalOpen, setModalOpen]       = useState(false);
  const [editingId, setEditingId]       = useState<string | null>(null);
  const [form, setForm]                 = useState<ProductFormState>(EMPTY_FORM);
  const [formError, setFormError]       = useState<string | null>(null);
  const [saving, setSaving]             = useState(false);

  const [viewing, setViewing]           = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting]         = useState(false);

  const LIMIT = 10;

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await productsService.getAll(page, LIMIT, search, statusFilter);
      setProducts(res.data ?? []);
      setTotal(res.total ?? res.data?.length ?? 0);
      setTotalPages(res.totalPages ?? 1);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = async (product: Product) => {
    setEditingId(product.id);
    setFormError(null);
    setModalOpen(true);
    // Load full details (list endpoint excludes description & features)
    try {
      const full = await productsService.getById(product.id);
      setForm({
        name:             full.name ?? '',
        slug:             full.slug ?? '',
        shortDescription: full.shortDescription ?? '',
        description:      full.description ?? '',
        featuresText:     Array.isArray(full.features) ? full.features.join('\n') : '',
        imageUrl:         full.imageUrl ?? '',
        sortOrder:        full.sortOrder ?? 0,
      });
    } catch {
      setForm({
        name:             product.name ?? '',
        slug:             product.slug ?? '',
        shortDescription: product.shortDescription ?? '',
        description:      product.description ?? '',
        featuresText:     Array.isArray(product.features) ? product.features.join('\n') : '',
        imageUrl:         product.imageUrl ?? '',
        sortOrder:        product.sortOrder ?? 0,
      });
    }
  };

  const handleViewDetails = async (product: Product) => {
    setViewing(product);
    try {
      const full = await productsService.getById(product.id);
      setViewing(full);
    } catch {
      // keep summary
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setFormError('Product name is required.');
      return;
    }
    setSaving(true);
    setFormError(null);

    const features = form.featuresText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: Partial<Product> = {
      name:             form.name.trim(),
      ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
      ...(form.shortDescription.trim() ? { shortDescription: form.shortDescription.trim() } : {}),
      ...(form.description.trim() ? { description: form.description.trim() } : {}),
      features,
      ...(form.imageUrl.trim() ? { imageUrl: form.imageUrl.trim() } : {}),
      sortOrder: Number(form.sortOrder) || 0,
    };

    try {
      if (editingId) {
        await productsService.update(editingId, payload);
        showToast('success', `Product "${payload.name}" updated.`);
      } else {
        await productsService.create(payload);
        showToast('success', `Product "${payload.name}" created.`);
      }
      setModalOpen(false);
      await loadProducts();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (product: Product) => {
    try {
      if (product.status === 'published') {
        await productsService.unpublish(product.id);
        showToast('success', `"${product.name}" moved to draft.`);
      } else {
        await productsService.publish(product.id);
        showToast('success', `"${product.name}" published.`);
      }
      await loadProducts();
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update publish status');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await productsService.delete(deleteTarget.id);
      showToast('success', `Product "${deleteTarget.name}" deleted.`);
      setDeleteTarget(null);
      await loadProducts();
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Failed to delete product');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminLayout
      title="Product Management"
      subtitle="Create, edit, publish, and manage the INTAM SOLUTIONS product catalog."
      breadcrumbs={[{ label: 'Products' }]}
      actions={
        <Button type="button" size="sm" onClick={openCreateModal}>
          <Plus size={15} /> Add Product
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
        placeholder="Search products by name, slug, summary…"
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
        itemLabel="product"
      />

      {loading ? (
        <LoadingState message="Loading products…" />
      ) : error ? (
        <ErrorState message={error} onRetry={loadProducts} />
      ) : products.length === 0 ? (
        <EmptyState
          title="No products found"
          description="Add your first product to populate the public product catalog."
          action={
            <Button type="button" size="sm" onClick={openCreateModal}>
              <Plus size={15} /> Add Product
            </Button>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full min-w-[740px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[0.7rem] font-extrabold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3.5">Product</th>
                <th className="px-4 py-3.5">Slug</th>
                <th className="px-4 py-3.5">Order</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Updated</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/80">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      {p.imageUrl ? (
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 bg-slate-50 object-cover"
                        />
                      ) : (
                        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-brand-100 bg-brand-50 text-brand-600">
                          <Box size={18} />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-extrabold text-slate-900">{p.name}</p>
                        {p.shortDescription && (
                          <p className="max-w-xs truncate text-slate-500">{p.shortDescription}</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-slate-600">{p.slug}</td>
                  <td className="px-4 py-3.5 font-bold text-slate-700">{p.sortOrder ?? 0}</td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap text-slate-500">
                    {p.updatedAt ? new Date(p.updatedAt).toLocaleDateString('en-IN') : '—'}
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
                        title="Edit product"
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        title="Delete product"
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

      {/* ── Create / Edit Product Modal ─────────────────────────────────── */}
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
            aria-label={editingId ? 'Edit Product' : 'Add New Product'}
            className="relative z-10 max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h3 className="text-base font-extrabold text-slate-900">
              {editingId ? 'Edit Product' : 'Add New Product'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Products appear in the public catalog under `/products`.
            </p>

            {formError && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <Input
                  label="Product Name *"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="4K ColorVu IP Bullet Camera"
                  required
                />
                <Input
                  label="Custom Slug (optional)"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="auto-generated-from-name"
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <Input
                    label="Short Description / Tagline"
                    value={form.shortDescription}
                    onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
                    placeholder="24/7 full-color perimeter surveillance camera"
                  />
                </div>
                <Input
                  label="Sort Order"
                  type="number"
                  min={0}
                  value={String(form.sortOrder)}
                  onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) || 0 })}
                />
              </div>

              <ImageUploader
                label="Product Image"
                value={form.imageUrl}
                onChange={(url) => setForm({ ...form, imageUrl: url })}
                folder="products"
              />

              <div className="flex flex-col gap-1.5">
                <label htmlFor="product-full-description" className="text-xs font-bold text-[#344258]">
                  Full Description
                </label>
                <textarea
                  id="product-full-description"
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Detailed product specifications, use cases, and hardware features…"
                  className="w-full rounded-[9px] border border-[#dce3ed] bg-[#fbfcfe] px-3.5 py-2.5 text-xs text-gray-900 outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-600/10"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="product-key-features" className="text-xs font-bold text-[#344258]">
                  Key Features (one per line)
                </label>
                <textarea
                  id="product-key-features"
                  rows={4}
                  value={form.featuresText}
                  onChange={(e) => setForm({ ...form, featuresText: e.target.value })}
                  placeholder={'IP67 Weatherproof Housing\n130 dB True WDR\nSmart Human & Vehicle Detection'}
                  className="w-full rounded-[9px] border border-[#dce3ed] bg-[#fbfcfe] px-3.5 py-2.5 text-xs text-gray-900 outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-600/10"
                />
              </div>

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
                  {editingId ? 'Save Changes' : 'Create Product'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── View Product Details Modal ──────────────────────────────────── */}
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
            aria-label={viewing.name}
            className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">{viewing.name}</h3>
                <p className="font-mono text-xs text-slate-500">/{viewing.slug}</p>
              </div>
              <StatusBadge status={viewing.status} />
            </div>

            {viewing.imageUrl && (
              <img
                src={viewing.imageUrl}
                alt={viewing.name}
                className="mt-4 h-48 w-full rounded-xl border border-slate-200 bg-slate-50 object-contain p-2"
              />
            )}

            <div className="mt-4 space-y-3 text-xs">
              {viewing.shortDescription && (
                <div>
                  <p className="font-bold text-slate-500">Summary</p>
                  <p className="mt-0.5 text-slate-800">{viewing.shortDescription}</p>
                </div>
              )}
              {viewing.description && (
                <div>
                  <p className="font-bold text-slate-500">Full Description</p>
                  <p className="mt-0.5 whitespace-pre-wrap leading-relaxed text-slate-700">
                    {viewing.description}
                  </p>
                </div>
              )}
              {viewing.features && viewing.features.length > 0 && (
                <div>
                  <p className="font-bold text-slate-500">Features</p>
                  <ul className="mt-1 space-y-1">
                    {viewing.features.map((f, i) => (
                      <li key={i} className="flex items-center gap-2 text-slate-700">
                        <span className="font-bold text-emerald-600">✓</span> {f}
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
        title="Delete Product"
        message={`Are you sure you want to permanently delete "${deleteTarget?.name}"? This action cannot be undone.`}
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
