'use client';
import { useState, useEffect, useCallback } from 'react';
import { Plus } from 'lucide-react';
import {
  AdminLayout,
  AdminModal,
  AdminFormFooter,
  AdminPreviewFooter,
  AdminTextarea,
  AdminRowActions,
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
import { servicesService } from '@/services/services.service';
import type { Service } from '@/types';

interface ServiceFormState {
  name: string;
  slug: string;
  icon: string;
  description: string;
  sortOrder: number;
}

const EMPTY_FORM: ServiceFormState = {
  name: '',
  slug: '',
  icon: '⚙️',
  description: '',
  sortOrder: 0,
};

export default function AdminServicesPage() {
  const { toasts, showToast, dismissToast } = useToast();

  const [services, setServices]         = useState<Service[]>([]);
  const [total, setTotal]               = useState(0);
  const [page, setPage]                 = useState(1);
  const [totalPages, setTotalPages]     = useState(1);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState<string | null>(null);
  const [search, setSearch]             = useState('');

  const [modalOpen, setModalOpen]       = useState(false);
  const [editingId, setEditingId]       = useState<string | null>(null);
  const [form, setForm]                 = useState<ServiceFormState>(EMPTY_FORM);
  const [formError, setFormError]       = useState<string | null>(null);
  const [saving, setSaving]             = useState(false);

  const [viewing, setViewing]           = useState<Service | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Service | null>(null);
  const [deleting, setDeleting]         = useState(false);

  const LIMIT = 10;

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await servicesService.getAll(page, LIMIT, search);
      setServices(res.data ?? []);
      setTotal(res.total ?? res.data?.length ?? 0);
      setTotalPages(res.totalPages ?? 1);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load services');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = async (service: Service) => {
    setEditingId(service.id);
    setFormError(null);
    setModalOpen(true);
    try {
      const full = await servicesService.getById(service.id);
      setForm({
        name:        full.name ?? '',
        slug:        full.slug ?? '',
        icon:        full.icon ?? '⚙️',
        description: full.description ?? '',
        sortOrder:   full.sortOrder ?? 0,
      });
    } catch {
      setForm({
        name:        service.name ?? '',
        slug:        service.slug ?? '',
        icon:        service.icon ?? '⚙️',
        description: service.description ?? '',
        sortOrder:   service.sortOrder ?? 0,
      });
    }
  };

  const handleViewDetails = async (service: Service) => {
    setViewing(service);
    try {
      const full = await servicesService.getById(service.id);
      setViewing(full);
    } catch {
      // keep summary
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setFormError('Service name is required.');
      return;
    }
    setSaving(true);
    setFormError(null);

    const payload: Partial<Service> = {
      name: form.name.trim(),
      ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
      ...(form.icon.trim() ? { icon: form.icon.trim() } : {}),
      ...(form.description.trim() ? { description: form.description.trim() } : {}),
      sortOrder: Number(form.sortOrder) || 0,
    };

    try {
      if (editingId) {
        await servicesService.update(editingId, payload);
        showToast('success', `Service "${payload.name}" updated.`);
      } else {
        await servicesService.create(payload);
        showToast('success', `Service "${payload.name}" created.`);
      }
      setModalOpen(false);
      await loadServices();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to save service');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await servicesService.delete(deleteTarget.id);
      showToast('success', `Service "${deleteTarget.name}" deleted.`);
      setDeleteTarget(null);
      await loadServices();
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Failed to delete service');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminLayout
      title="Service Management"
      subtitle="Manage company services, AMC offerings, and icons displayed on Home and Services pages."
      breadcrumbs={[{ label: 'Services' }]}
      actions={
        <Button type="button" size="sm" onClick={openCreateModal}>
          <Plus size={15} /> Add Service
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
        placeholder="Search services by name, slug, description…"
        totalCount={total}
        itemLabel="service"
      />

      {loading ? (
        <LoadingState message="Loading services…" />
      ) : error ? (
        <ErrorState message={error} onRetry={loadServices} />
      ) : services.length === 0 ? (
        <EmptyState
          title="No services listed yet"
          description="Add your first service offering so it appears on the Home and Services pages."
          action={
            <Button type="button" size="sm" onClick={openCreateModal}>
              <Plus size={15} /> Add Service
            </Button>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[0.7rem] font-extrabold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3.5">Service</th>
                <th className="px-4 py-3.5">Slug</th>
                <th className="px-4 py-3.5">Order</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Updated</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {services.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/80">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-lg text-brand-700">
                        {s.icon || '⚙️'}
                      </span>
                      <span className="font-extrabold text-slate-900">{s.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-slate-600">{s.slug}</td>
                  <td className="px-4 py-3.5 font-bold text-slate-700">{s.sortOrder ?? 0}</td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={s.status} />
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap text-slate-500">
                    {s.updatedAt ? new Date(s.updatedAt).toLocaleDateString('en-IN') : '—'}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <AdminRowActions
                      onView={() => void handleViewDetails(s)}
                      onEdit={() => void openEditModal(s)}
                      editTitle="Edit service"
                      onDelete={() => setDeleteTarget(s)}
                      deleteTitle="Delete service"
                    />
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

      {/* ── Create / Edit Service Modal ─────────────────────────────────── */}
      <AdminModal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        ariaLabel={editingId ? 'Edit Service' : 'Add New Service'}
        maxWidthClass="max-w-lg"
        scrollable={false}
      >
        <h3 className="text-base font-extrabold text-slate-900">
          {editingId ? 'Edit Service' : 'Add New Service'}
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Services appear on the Home page and `/services` catalog.
        </p>

        {formError && (
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">
            {formError}
          </div>
        )}

        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Input
              label="Service Name *"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Consultation & Site Design"
              required
            />
            <Input
              label="Custom Slug (optional)"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              placeholder="consultation-site-design"
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <Input
              label="Icon (Emoji or Symbol)"
              value={form.icon}
              onChange={(e) => setForm({ ...form, icon: e.target.value })}
              placeholder="🛡️ / ⚙️ / ⌕"
            />
            <Input
              label="Sort Order"
              type="number"
              min={0}
              value={String(form.sortOrder)}
              onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) || 0 })}
            />
          </div>

          <AdminTextarea
            id="service-description"
            label="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe the scope, deliverables, and benefits of this service…"
          />

          <AdminFormFooter
            onCancel={() => setModalOpen(false)}
            saving={saving}
            submitLabel={editingId ? 'Save Changes' : 'Create Service'}
          />
        </form>
      </AdminModal>

      {/* ── View Service Modal ──────────────────────────────────────────── */}
      <AdminModal
        open={!!viewing}
        onClose={() => setViewing(null)}
        ariaLabel={viewing?.name ?? 'Service Details'}
        maxWidthClass="max-w-md"
        scrollable={false}
      >
        {viewing && (
          <>
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3.5">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-2xl">
                {viewing.icon || '⚙️'}
              </span>
              <div className="flex-1">
                <h3 className="text-base font-extrabold text-slate-900">{viewing.name}</h3>
                <p className="font-mono text-xs text-slate-500">/{viewing.slug}</p>
              </div>
              <StatusBadge status={viewing.status} />
            </div>

            <div className="mt-4 text-xs leading-relaxed text-slate-700">
              {viewing.description || 'No description provided.'}
            </div>

            <AdminPreviewFooter
              onClose={() => setViewing(null)}
              onEdit={() => {
                const s = viewing;
                setViewing(null);
                void openEditModal(s);
              }}
            />
          </>
        )}
      </AdminModal>

      <ConfirmationDialog
        open={!!deleteTarget}
        title="Delete Service"
        message={`Are you sure you want to permanently delete "${deleteTarget?.name}"?`}
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
