import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Eye, RotateCcw } from 'lucide-react';
import { getOrders } from '../services/orderService';
import { useNotification } from '../context/NotificationContext';
import useDebounce from '../hooks/useDebounce';
import { formatCurrency } from '../utils/currency';
import { formatDate, getErrorMessage } from '../utils/formatters';
import DataTable from '../components/DataTable';
import SearchBar from '../components/SearchBar';

const OrderListPage = () => {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(search, 350);
  const { notifyError } = useNotification();

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getOrders({
        search: debouncedSearch,
        startDate,
        endDate,
        page,
        limit: 10,
      });
      setOrders(res.data || []);
      setPagination(res.pagination || null);
    } catch (error) {
      notifyError(getErrorMessage(error, 'Failed to fetch orders'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, startDate, endDate, page, notifyError]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleResetFilters = () => {
    setSearch('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const columns = [
    {
      key: 'orderNumber',
      header: 'Order Number',
      render: (row) => (
        <Link
          to={`/orders/${row._id}`}
          className="font-mono text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
        >
          {row.orderNumber}
        </Link>
      ),
    },
    {
      key: 'orderDate',
      header: 'Order Date',
      render: (row) => <span className="text-slate-600">{formatDate(row.orderDate)}</span>,
    },
    {
      key: 'customerName',
      header: 'Customer Name',
      render: (row) => (
        <div>
          <span className="block font-medium text-slate-900">
            {row.customer?.customerName || 'Unknown Customer'}
          </span>
          {row.customer?.email && (
            <span className="block text-xs text-slate-500">{row.customer.email}</span>
          )}
        </div>
      ),
    },
    {
      key: 'productCount',
      header: 'Number of Products',
      align: 'center',
      render: (row) => (
        <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
          {row.items?.length || 0} {row.items?.length === 1 ? 'item' : 'items'}
        </span>
      ),
    },
    {
      key: 'grandTotal',
      header: 'Grand Total',
      align: 'right',
      render: (row) => (
        <span className="font-semibold text-slate-900">{formatCurrency(row.grandTotal)}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      render: (row) => (
        <Link
          to={`/orders/${row._id}`}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <Eye className="h-3.5 w-3.5 text-indigo-600" />
          View Details
        </Link>
      ),
    },
  ];

  const hasFilters = Boolean(search || startDate || endDate);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search by order # or customer name..."
          />
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              aria-label="Filter from date"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              aria-label="Filter to date"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>

        <Link
          to="/orders/new"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-2xs hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Create Order
        </Link>
      </div>

      <DataTable
        columns={columns}
        data={orders}
        loading={loading}
        pagination={pagination}
        onPageChange={setPage}
        emptyTitle="No orders found"
        emptyDescription="No orders match your current filters. Create a new order to get started."
        emptyAction={
          <Link
            to="/orders/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Create Order
          </Link>
        }
      />
    </div>
  );
};

export default OrderListPage;
