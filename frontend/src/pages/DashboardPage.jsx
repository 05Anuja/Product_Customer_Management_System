import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  CheckCircle2,
  Users,
  UserCheck,
  ShoppingCart,
  DollarSign,
  Plus,
  AlertTriangle,
  ArrowRight,
  Eye,
} from 'lucide-react';
import { getDashboardStats } from '../services/dashboardService';
import { useNotification } from '../context/NotificationContext';
import { formatCurrency } from '../utils/currency';
import { formatDate, getErrorMessage } from '../utils/formatters';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const DashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const { notifyError } = useNotification();

  useEffect(() => {
    let mounted = true;
    const fetchStats = async () => {
      try {
        setLoading(true);
        const res = await getDashboardStats();
        if (mounted) {
          setStats(res.data);
        }
      } catch (error) {
        if (mounted) {
          notifyError(getErrorMessage(error, 'Failed to load dashboard statistics'));
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchStats();
    return () => {
      mounted = false;
    };
  }, [notifyError]);

  if (loading) {
    return <LoadingSpinner label="Loading dashboard..." fullHeight />;
  }

  const data = stats || {
    totalProducts: 0,
    activeProducts: 0,
    totalCustomers: 0,
    activeCustomers: 0,
    totalOrders: 0,
    totalRevenue: 0,
    recentOrders: [],
    lowStockProducts: [],
  };

  return (
    <div className="space-y-6">
      {/* Quick Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Quick Actions</h2>
          <p className="text-xs text-slate-500">Jump straight into daily operations</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/products/new"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-4 w-4 text-indigo-600" />
            Add Product
          </Link>
          <Link
            to="/customers/new"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-4 w-4 text-emerald-600" />
            Add Customer
          </Link>
          <Link
            to="/orders/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Create Order
          </Link>
        </div>
      </div>

      {/* Statistics Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Total Products"
          value={data.totalProducts}
          subtitle="All catalog items"
          icon={Package}
          tone="indigo"
        />
        <StatCard
          title="Active Products"
          value={data.activeProducts}
          subtitle="Available for ordering"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Total Customers"
          value={data.totalCustomers}
          subtitle="Registered accounts"
          icon={Users}
          tone="sky"
        />
        <StatCard
          title="Active Customers"
          value={data.activeCustomers}
          subtitle="Eligible for orders"
          icon={UserCheck}
          tone="violet"
        />
        <StatCard
          title="Total Orders"
          value={data.totalOrders}
          subtitle="Completed orders"
          icon={ShoppingCart}
          tone="amber"
        />
        <StatCard
          title="Total Revenue"
          value={formatCurrency(data.totalRevenue)}
          subtitle="Cumulative order value"
          icon={DollarSign}
          tone="emerald"
        />
      </div>

      {/* Recent Orders & Low Stock Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent Orders */}
        <section className="lg:col-span-2 rounded-xl border border-slate-200 bg-white shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Recent Orders</h2>
              <p className="text-xs text-slate-500">Latest orders placed in the system</p>
            </div>
            <Link
              to="/orders"
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {data.recentOrders.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No orders yet"
                description="Create your first order to see recent transactions here."
                action={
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
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Order #
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Customer
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Date
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Total
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {data.recentOrders.map((order) => (
                    <tr key={order._id} className="hover:bg-slate-50/80">
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">
                        {order.orderNumber}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                        {order.customer?.customerName || 'Unknown Customer'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                        {formatDate(order.orderDate)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-900">
                        {formatCurrency(order.grandTotal)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Link
                          to={`/orders/${order._id}`}
                          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Low Stock Products */}
        <section className="rounded-xl border border-slate-200 bg-white shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              <div>
                <h2 className="text-base font-semibold text-slate-900">Low Stock Products</h2>
                <p className="text-xs text-slate-500">10 units or fewer remaining</p>
              </div>
            </div>
            <Link
              to="/products"
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              Catalog
            </Link>
          </div>

          {data.lowStockProducts.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">
              All products are sufficiently stocked.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.lowStockProducts.map((product) => (
                <li
                  key={product._id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <Link
                      to={`/products/${product._id}/edit`}
                      className="block truncate text-sm font-medium text-slate-900 hover:text-indigo-600"
                    >
                      {product.productName}
                    </Link>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      {product.productId && (
                        <span className="font-mono text-xs font-semibold text-indigo-600">
                          {product.productId}
                        </span>
                      )}
                      <span className="text-xs text-slate-500">{product.productCode}</span>
                      <StatusBadge status={product.status} />
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                      product.availableStock === 0
                        ? 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20'
                        : 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20'
                    }`}
                  >
                    {product.availableStock} left
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

export default DashboardPage;
