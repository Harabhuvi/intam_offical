import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button, Input } from '@/components/ui';
import {
  SearchBar,
  Pagination,
  ConfirmationDialog,
  LoadingState,
  EmptyState,
  ErrorState,
  StatusBadge,
  AdminFormModal,
  AdminDetailModal,
  AdminCheckboxField,
  AdminTextarea,
  AdminRowActions,
} from '@/components/admin/AdminUI';
import ServicesPage from '@/features/services/ServicesPage';
import { servicesService } from '@/services/services.service';

jest.mock('@/components/layout/Navbar', () => ({ Navbar: () => <nav /> }));
jest.mock('@/components/layout/Footer', () => ({ Footer: () => <footer /> }));
jest.mock('@/services/services.service', () => ({
  servicesService: { getAll: jest.fn(), getById: jest.fn() },
}));

describe('Shared UI, Admin Primitives & ServicesPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('Button handles click events and disables interaction while loading', async () => {
    const user = userEvent.setup();
    const onClick = jest.fn();
    const { rerender } = render(<Button onClick={onClick}>Submit Order</Button>);

    await user.click(screen.getByRole('button', { name: 'Submit Order' }));
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button loading onClick={onClick}>
        Submitting
      </Button>,
    );
    expect(screen.getByRole('button', { name: 'Submitting' })).toBeDisabled();
  });

  it('Input binds label to input, shows error over helperText, and accepts text', async () => {
    const user = userEvent.setup();
    render(<Input label="Work Email" helperText="Use company domain" error="Email required" />);

    const input = screen.getByLabelText('Work Email');
    await user.type(input, 'ops@intam.com');

    expect(input).toHaveValue('ops@intam.com');
    expect(screen.getByText('Email required')).toBeInTheDocument();
    expect(screen.queryByText('Use company domain')).not.toBeInTheDocument();
  });

  it('SearchBar, Pagination, StatusBadge, and State components handle user actions', async () => {
    const user = userEvent.setup();
    const onSearchChange = jest.fn();
    const onFilterChange = jest.fn();
    const onPageChange = jest.fn();
    const onRetry = jest.fn();

    render(
      <div>
        <SearchBar
          search="cctv"
          onSearchChange={onSearchChange}
          filters={[
            { label: 'All', value: 'all' },
            { label: 'Published', value: 'published' },
          ]}
          activeFilter="all"
          onFilterChange={onFilterChange}
          totalCount={3}
          itemLabel="item"
        />
        <Pagination page={2} totalPages={3} total={25} limit={10} onPageChange={onPageChange} />
        <StatusBadge status="published" />
        <LoadingState message="Fetching..." />
        <EmptyState title="Empty Inbox" />
        <ErrorState message="Load failed" onRetry={onRetry} />
      </div>,
    );

    await user.click(screen.getByRole('button', { name: 'Published' }));
    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    await user.click(screen.getByRole('button', { name: /Prev/i }));
    await user.click(screen.getByRole('button', { name: /Retry/i }));

    expect(onFilterChange).toHaveBeenCalledWith('published');
    expect(onSearchChange).toHaveBeenCalledWith('');
    expect(onPageChange).toHaveBeenCalledWith(1);
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByText('(3 items)')).toBeInTheDocument();
    expect(screen.getByText('published')).toBeInTheDocument();
    expect(screen.getByText('Fetching...')).toBeInTheDocument();
    expect(screen.getByText('Empty Inbox')).toBeInTheDocument();
  });

  it('Admin modals, form helpers, ConfirmationDialog, and RowActions fire callbacks', async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn((e: React.FormEvent) => e.preventDefault());
    const onConfirm = jest.fn();
    const onView = jest.fn();
    const onEdit = jest.fn();
    const onDelete = jest.fn();

    render(
      <div>
        <AdminFormModal
          open
          onClose={jest.fn()}
          title="Edit Entry"
          subtitle="Subtext"
          saving={false}
          submitLabel="Save Entry"
          onSubmit={onSubmit}
        >
          <AdminTextarea id="notes" label="Notes" value="hello" onChange={jest.fn()} />
          <AdminCheckboxField label="Featured" checked={false} onChange={jest.fn()} />
        </AdminFormModal>
        <AdminDetailModal open onClose={jest.fn()} title="Preview Item" status="active" onEdit={onEdit}>
          <p>Details body</p>
        </AdminDetailModal>
        <ConfirmationDialog
          open
          title="Delete Item"
          message="Confirm delete?"
          onConfirm={onConfirm}
          onCancel={jest.fn()}
        />
        <AdminRowActions
          onView={onView}
          onToggle={jest.fn()}
          isToggleActive
          toggleTitle="Disable"
          toggleVariant="lock"
          onEdit={onEdit}
          editTitle="Edit row"
          onDelete={onDelete}
          deleteTitle="Delete row"
        />
      </div>,
    );

    expect(screen.getByLabelText('Notes')).toHaveValue('hello');
    await user.click(screen.getByRole('button', { name: 'Save Entry' }));
    await user.click(screen.getByRole('button', { name: 'Delete Permanently' }));
    await user.click(screen.getByTitle('View details'));
    await user.click(screen.getByTitle('Delete row'));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onView).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('ServicesPage handles loading, error retry, and empty state transitions', async () => {
    (servicesService.getAll as jest.Mock)
      .mockRejectedValueOnce(new Error('Service catalog unreachable'))
      .mockResolvedValueOnce({ data: [] });

    render(<ServicesPage />);

    expect(await screen.findByText('Service catalog unreachable')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    expect(await screen.findByText('No services published yet')).toBeInTheDocument();
  });
});
