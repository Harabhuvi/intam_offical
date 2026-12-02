'use client';
import { useState, useCallback } from 'react';
import {
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Upload,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Inbox,
  Eye,
  Pencil,
  Trash2,
  Globe,
  EyeOff,
  Lock,
  Unlock,
} from 'lucide-react';
import { Button } from '@/components/ui';
import { mediaService } from '@/services/media.service';

// ── 1. Toast Notifications ──────────────────────────────────────────────────
export interface ToastItem {
  id: number;
  type: 'success' | 'error';
  message: string;
}

export function useToast() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return { toasts, showToast, dismissToast };
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed right-4 bottom-4 z-[999] flex flex-col gap-2.5 max-w-sm w-full">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 shadow-lg-soft backdrop-blur-md transition-all ${
            t.type === 'success'
              ? 'border-emerald-200 bg-emerald-50/95 text-emerald-900'
              : 'border-red-200 bg-red-50/95 text-red-900'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {t.type === 'success' ? (
              <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" />
            ) : (
              <XCircle size={18} className="mt-0.5 shrink-0 text-red-600" />
            )}
            <p className="text-xs font-bold leading-relaxed">{t.message}</p>
          </div>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            aria-label="Dismiss notification"
            className="rounded p-0.5 opacity-70 hover:opacity-100"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

// ── 2. SearchBar & Status Filter Toolbar ────────────────────────────────────
interface FilterOption {
  label: string;
  value: string;
}

interface SearchBarProps {
  search: string;
  onSearchChange: (val: string) => void;
  placeholder?: string;
  filters?: FilterOption[];
  activeFilter?: string;
  onFilterChange?: (val: string) => void;
  totalCount?: number;
  itemLabel?: string;
}

export function SearchBar({
  search,
  onSearchChange,
  placeholder = 'Search records…',
  filters,
  activeFilter,
  onFilterChange,
  totalCount,
  itemLabel = 'record',
}: SearchBarProps) {
  return (
    <div className="mb-5 flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs sm:flex-row sm:items-center">
      <div className="flex flex-wrap items-center gap-2">
        {filters && onFilterChange && (
          <div className="flex flex-wrap gap-1.5">
            {filters.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => onFilterChange(f.value)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                  activeFilter === f.value
                    ? 'border-brand-600 bg-brand-600 text-white shadow-xs'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
        {typeof totalCount === 'number' && (
          <span className="ml-1 text-xs font-semibold text-slate-500">
            ({totalCount} {totalCount === 1 ? itemLabel : `${itemLabel}s`})
          </span>
        )}
      </div>

      <div className="relative w-full sm:max-w-[320px]">
        <Search
          size={15}
          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="w-full rounded-DEFAULT border border-slate-200 bg-slate-50/70 py-2 pr-8 pl-9 text-xs font-medium text-slate-900 outline-none transition focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-600/10"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Clear search"
            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
          >
            <X size={13} />
          </button>
        )}
      </div>
    </div>
  );
}

// ── 3. Pagination ───────────────────────────────────────────────────────────
interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onPageChange: (nextPage: number) => void;
}

export function Pagination({
  page,
  totalPages,
  total,
  limit,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1 && total <= limit) return null;

  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end   = Math.min(page * limit, total);

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
      <p>
        Showing <strong className="text-slate-900">{start}</strong>–
        <strong className="text-slate-900">{end}</strong> of{' '}
        <strong className="text-slate-900">{total}</strong>
      </p>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft size={14} /> Prev
        </button>
        <span className="px-2 font-bold text-slate-800">
          Page {page} of {Math.max(1, totalPages)}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}

// ── 4. ConfirmationDialog ───────────────────────────────────────────────────
interface ConfirmationDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmationDialog({
  open,
  title,
  message,
  confirmLabel = 'Delete Permanently',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmationDialogProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Cancel dialog"
        onClick={onCancel}
        className="fixed inset-0 cursor-default bg-slate-950/60 backdrop-blur-xs"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <AlertTriangle size={22} />
          </div>
          <div>
            <h3 id="confirm-dialog-title" className="text-base font-extrabold text-slate-900">
              {title}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{message}</p>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2.5">
          <Button type="button" variant="ghost" size="sm" onClick={onCancel} disabled={loading}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            size="sm"
            loading={loading}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── 5. ImageUploader (Direct file upload via /api/v1/media/upload + URL input)
interface ImageUploaderProps {
  label?: string;
  value: string;
  onChange: (url: string) => void;
  folder?: string;
}

export function ImageUploader({
  label = 'Image URL or Upload File',
  value,
  onChange,
  folder = 'general',
}: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const media = await mediaService.upload(file, folder);
      const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
      const resolvedUrl = media.url.startsWith('http')
        ? media.url
        : `${baseUrl}${media.url.startsWith('/') ? '' : '/'}${media.url}`;
      onChange(resolvedUrl);
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : 'File upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-bold tracking-tight text-[#344258]">{label}</label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://example.com/image.jpg"
          className="flex-1 rounded-[9px] border border-[#dce3ed] bg-[#fbfcfe] px-3.5 py-2 text-xs text-gray-900 outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-600/10"
        />
        <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[9px] border border-brand-200 bg-brand-50 px-3.5 py-2 text-xs font-bold text-brand-700 transition hover:bg-brand-100 whitespace-nowrap">
          <Upload size={14} />
          <span>{uploading ? 'Uploading…' : 'Upload File'}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
            onChange={handleFileChange}
            disabled={uploading}
            className="hidden"
          />
        </label>
      </div>
      {uploadError && <p className="text-xs font-medium text-red-600">{uploadError}</p>}
      {value && (
        <div className="mt-1.5 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2">
          <img
            src={value}
            alt="Preview"
            className="h-14 w-14 rounded-lg border border-slate-200 bg-white object-cover"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-slate-700">{value}</p>
            <button
              type="button"
              onClick={() => onChange('')}
              className="mt-0.5 text-[0.7rem] font-bold text-red-600 hover:underline"
            >
              Remove image
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── 6. LoadingState, EmptyState, ErrorState & StatusBadge ───────────────────
export function LoadingState({ message = 'Loading records…' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-slate-500">
      <div className="h-9 w-9 animate-spin rounded-full border-3 border-slate-200 border-t-brand-600" />
      <p className="text-xs font-semibold">{message}</p>
    </div>
  );
}

export function EmptyState({
  title = 'No records found',
  description = 'Get started by creating a new item or adjusting your search filters.',
  action,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed border-slate-300 bg-white py-16 px-4 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
        <Inbox size={24} />
      </div>
      <h3 className="text-sm font-extrabold text-slate-900">{title}</h3>
      <p className="max-w-sm text-xs text-slate-500">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-red-200 bg-red-50/60 py-14 px-4 text-center">
      <p className="text-sm font-bold text-red-700">{message}</p>
      {onRetry && (
        <Button type="button" size="sm" onClick={onRetry}>
          <RefreshCw size={14} /> Retry
        </Button>
      )}
    </div>
  );
}

export function StatusBadge({ status }: { status?: string }) {
  const s = (status ?? 'draft').toLowerCase();
  const styles: Record<string, string> = {
    published: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    active:    'border-emerald-200 bg-emerald-50 text-emerald-700',
    draft:     'border-amber-200 bg-amber-50 text-amber-800',
    closed:    'border-slate-200 bg-slate-100 text-slate-600',
    inactive:  'border-slate-200 bg-slate-100 text-slate-600',
    archived:  'border-slate-200 bg-slate-100 text-slate-600',
    new:       'border-blue-200 bg-blue-50 text-blue-700',
    read:      'border-indigo-200 bg-indigo-50 text-indigo-700',
    replied:   'border-emerald-200 bg-emerald-50 text-emerald-700',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[0.7rem] font-extrabold uppercase tracking-wider ${
        styles[s] ?? 'border-slate-200 bg-slate-100 text-slate-600'
      }`}
    >
      {s}
    </span>
  );
}

// ── 7. Shared Modal, Textarea, Form/Preview Footers & Row Actions ───────────
export function AdminModal({
  open,
  onClose,
  ariaLabel,
  maxWidthClass = 'max-w-xl',
  scrollable = true,
  children,
}: {
  open: boolean;
  onClose: () => void;
  ariaLabel: string;
  maxWidthClass?: string;
  scrollable?: boolean;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close modal"
        onClick={onClose}
        className="fixed inset-0 cursor-default bg-slate-950/60 backdrop-blur-xs"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        className={`relative z-10 w-full ${maxWidthClass} ${
          scrollable ? 'max-h-[92vh] overflow-y-auto ' : ''
        }rounded-2xl bg-white p-6 shadow-2xl`}
      >
        {children}
      </div>
    </div>
  );
}

export function AdminFormFooter({
  onCancel,
  saving,
  submitLabel,
}: {
  onCancel: () => void;
  saving: boolean;
  submitLabel: string;
}) {
  return (
    <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
      <Button type="button" variant="ghost" size="sm" onClick={onCancel} disabled={saving}>
        Cancel
      </Button>
      <Button type="submit" size="sm" loading={saving}>
        {submitLabel}
      </Button>
    </div>
  );
}

export function AdminPreviewFooter({
  onClose,
  onEdit,
}: {
  onClose: () => void;
  onEdit?: () => void;
}) {
  return (
    <div className="mt-6 flex justify-end gap-2">
      <Button type="button" variant="ghost" size="sm" onClick={onClose}>
        Close
      </Button>
      {onEdit && (
        <Button type="button" size="sm" onClick={onEdit}>
          <Pencil size={14} /> Edit
        </Button>
      )}
    </div>
  );
}

export function AdminTextarea({
  id,
  label,
  rows = 4,
  value,
  onChange,
  placeholder,
  className = '',
}: {
  id: string;
  label: string;
  rows?: number;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-bold text-[#344258]">
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`w-full rounded-[9px] border border-[#dce3ed] bg-[#fbfcfe] px-3.5 py-2.5 text-xs text-gray-900 outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-600/10 ${className}`.trim()}
      />
    </div>
  );
}

export function AdminCheckboxField({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-800">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
      />
      <span>{label}</span>
    </label>
  );
}

export function AdminFormModal({
  open,
  onClose,
  title,
  subtitle,
  error,
  saving,
  submitLabel,
  onSubmit,
  maxWidthClass = 'max-w-xl',
  scrollable = true,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle: React.ReactNode;
  error?: string | null;
  saving: boolean;
  submitLabel: string;
  onSubmit: (e: React.FormEvent) => void;
  maxWidthClass?: string;
  scrollable?: boolean;
  children: React.ReactNode;
}) {
  return (
    <AdminModal
      open={open}
      onClose={onClose}
      ariaLabel={title}
      maxWidthClass={maxWidthClass}
      scrollable={scrollable}
    >
      <h3 className="text-base font-extrabold text-slate-900">{title}</h3>
      <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>

      {error && (
        <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={onSubmit} className="mt-4 space-y-4">
        {children}
        <AdminFormFooter onCancel={onClose} saving={saving} submitLabel={submitLabel} />
      </form>
    </AdminModal>
  );
}

export function AdminDetailModal({
  open,
  onClose,
  title,
  subtitle,
  status,
  onEdit,
  maxWidthClass = 'max-w-lg',
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: React.ReactNode;
  status?: string;
  onEdit?: () => void;
  maxWidthClass?: string;
  children: React.ReactNode;
}) {
  return (
    <AdminModal open={open} onClose={onClose} ariaLabel={title} maxWidthClass={maxWidthClass}>
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div>
          <h3 className="text-base font-extrabold text-slate-900">{title}</h3>
          {subtitle}
        </div>
        <StatusBadge status={status} />
      </div>

      {children}

      <AdminPreviewFooter onClose={onClose} onEdit={onEdit} />
    </AdminModal>
  );
}

export function AdminRowActions({
  onView,
  viewTitle = 'View details',
  onToggle,
  isToggleActive,
  toggleTitle,
  toggleVariant = 'publish',
  onEdit,
  editTitle,
  onDelete,
  deleteTitle,
}: {
  onView?: () => void;
  viewTitle?: string;
  onToggle?: () => void;
  isToggleActive?: boolean;
  toggleTitle?: string;
  toggleVariant?: 'publish' | 'lock';
  onEdit: () => void;
  editTitle: string;
  onDelete: () => void;
  deleteTitle: string;
}) {
  const renderToggleIcon = () => {
    if (toggleVariant === 'lock') {
      return isToggleActive ? <Lock size={14} /> : <Unlock size={14} />;
    }
    return isToggleActive ? <EyeOff size={14} /> : <Globe size={14} />;
  };

  return (
    <div className="inline-flex items-center gap-1.5">
      {onView && (
        <button
          type="button"
          onClick={onView}
          title={viewTitle}
          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600"
        >
          <Eye size={14} />
        </button>
      )}
      {onToggle && (
        <button
          type="button"
          onClick={onToggle}
          title={toggleTitle}
          className={`rounded-lg border p-1.5 ${
            isToggleActive
              ? 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
          }`}
        >
          {renderToggleIcon()}
        </button>
      )}
      <button
        type="button"
        onClick={onEdit}
        title={editTitle}
        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600"
      >
        <Pencil size={14} />
      </button>
      <button
        type="button"
        onClick={onDelete}
        title={deleteTitle}
        className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}
