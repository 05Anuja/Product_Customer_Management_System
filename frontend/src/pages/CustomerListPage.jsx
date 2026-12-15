import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { deleteCustomer, getCustomers } from '../services/customerService';
import { useNotification } from '../context/NotificationContext';
import useDebounce from '../hooks/useDebounce';
import { getErrorMessage } from '../utils/formatters';
import DataTable from '../components/DataTable';
import SearchBar from '../components/SearchBar';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';

const CustomerListPage = () => {
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const debouncedSearch = useDebounce(search, 350);
  const { notifySuccess, notifyError } = useNotification();

  const fetchCustomers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getCustomers({
        search: debouncedSearch,
        status: statusFilter,
        page,
        limit: 10,
      });
      setCustomers(res.data || []);
      setPagination(res.pagination || null);
    } catch (error) {
      notifyError(getErrorMessage(error, 'Failed to fetch customers'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, page, notifyError]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const handleSearchChange = (value) => {
    setSearch(value);
    setPage(1);
  };

  const handleStatusChange = (e) => {
    setStatusFilter(e.target.value);
    setPage(1);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      await deleteCustomer(deleteTarget._id);
      notifySuccess(`Customer "${deleteTarget.customerName}" deleted successfully`);
      setDeleteTarget(null);
      fetchCustomers();
    } catch (error) {
      notifyError(getErrorMessage(error, 'Failed to delete customer'));
    } finally {
      setIsDeleting(false);
    }
  };

  const columns = [
    {
      key: 'customerName',
      header: 'Customer Name',
      render: (row) => <span className="font-medium text-slate-900">{row.customerName}</span>,
    },
    {
      key: 'email',
      header: 'Email Address',
      render: (row) => <span className="text-slate-600">{row.email}</span>,
    },
    {
      key: 'mobileNumber',
      header: 'Mobile Number',
      render: (row) => <span className="text-slate-600">{row.mobileNumber}</span>,
    },
    {
      key: 'address',
      header: 'Address',
      render: (row) => (
        <span className="block max-w-xs truncate text-slate-600" title={row.address}>
          {row.address}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <Link
            to={`/customers/${row._id}/edit`}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Link>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50/50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <SearchBar
            value={search}
            onChange={handleSearchChange}
            placeholder="Search by name, email, or mobile number..."
          />
          <select
            value={statusFilter}
            onChange={handleStatusChange}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:w-44"
            aria-label="Filter customers by status"
          >
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <Link
          to="/customers/new"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-2xs hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add Customer
        </Link>
      </div>

      <DataTable
        columns={columns}
        data={customers}
        loading={loading}
        pagination={pagination}
        onPageChange={setPage}
        emptyTitle="No customers found"
        emptyDescription="No customers match your current search or filter. Add a new customer to get started."
        emptyAction={
          <Link
            to="/customers/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Customer
          </Link>
        }
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Customer"
        message={`Are you sure you want to delete "${deleteTarget?.customerName}"? This action cannot be undone.`}
        confirmText="Delete Customer"
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default CustomerListPage;
