import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Mail, MapPin, Phone, User } from 'lucide-react';
import { getOrderById } from '../services/orderService';
import { useNotification } from '../context/NotificationContext';
import { formatCurrency } from '../utils/currency';
import { formatDateTime, getErrorMessage } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';

const OrderDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { notifyError } = useNotification();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const fetchOrder = async () => {
      try {
        setLoading(true);
        const res = await getOrderById(id);
        if (mounted) {
          setOrder(res.data);
        }
      } catch (error) {
        if (mounted) {
          notifyError(getErrorMessage(error, 'Failed to load order details'));
          navigate('/orders');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchOrder();
    return () => {
      mounted = false;
    };
  }, [id, navigate, notifyError]);

  if (loading) {
    return <LoadingSpinner label="Loading order details..." fullHeight />;
  }

  if (!order) return null;

  const customer = order.customer || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/orders"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Orders
        </Link>

        <Link
          to="/orders/new"
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Create Another Order
        </Link>
      </div>

      {/* Order Header & Customer Info */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Order Summary
          </p>
          <h2 className="mt-1 font-mono text-xl font-bold text-slate-900">{order.orderNumber}</h2>

          <div className="mt-4 space-y-2.5 text-sm text-slate-600">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-slate-400" />
              <span>{formatDateTime(order.orderDate)}</span>
            </div>
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <span className="text-slate-500">Total Line Items</span>
              <span className="font-semibold text-slate-900">{order.items?.length || 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Grand Total</span>
              <span className="text-lg font-bold text-indigo-600">
                {formatCurrency(order.grandTotal)}
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Customer Information
            </p>
            {customer.status && <StatusBadge status={customer.status} />}
          </div>

          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex items-start gap-2.5">
              <User className="mt-0.5 h-4 w-4 text-slate-400" />
              <div>
                <p className="text-xs text-slate-500">Customer Name</p>
                <p className="text-sm font-semibold text-slate-900">
                  {customer.customerName || 'Unknown Customer'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Mail className="mt-0.5 h-4 w-4 text-slate-400" />
              <div>
                <p className="text-xs text-slate-500">Email Address</p>
                <p className="text-sm font-medium text-slate-800">{customer.email || '—'}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Phone className="mt-0.5 h-4 w-4 text-slate-400" />
              <div>
                <p className="text-xs text-slate-500">Mobile Number</p>
                <p className="text-sm font-medium text-slate-800">{customer.mobileNumber || '—'}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 text-slate-400" />
              <div>
                <p className="text-xs text-slate-500">Address</p>
                <p className="text-sm text-slate-700">{customer.address || '—'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Order Items Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
        <div className="border-b border-slate-200 px-6 py-4">
          <h3 className="text-base font-semibold text-slate-900">Ordered Products</h3>
          <p className="text-xs text-slate-500">
            Product names and unit prices reflect historical values at the time of order
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  #
                </th>
                <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Product Code
                </th>
                <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Product Name
                </th>
                <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Quantity
                </th>
                <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Unit Price
                </th>
                <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Line Total
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {order.items?.map((item, idx) => (
                <tr key={`${item.product?._id || item.product}-${idx}`}>
                  <td className="px-6 py-3.5 text-slate-500">{idx + 1}</td>
                  <td className="px-6 py-3.5 font-mono text-xs font-semibold text-slate-700">
                    {item.productCode || item.product?.productCode || '—'}
                  </td>
                  <td className="px-6 py-3.5 font-medium text-slate-900">{item.productName}</td>
                  <td className="px-6 py-3.5 text-right text-slate-700">{item.quantity}</td>
                  <td className="px-6 py-3.5 text-right text-slate-700">
                    {formatCurrency(item.unitPrice)}
                  </td>
                  <td className="px-6 py-3.5 text-right font-semibold text-slate-900">
                    {formatCurrency(item.lineTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-slate-200 bg-slate-50">
              <tr>
                <td colSpan="5" className="px-6 py-4 text-right text-sm font-semibold text-slate-700">
                  Grand Total
                </td>
                <td className="px-6 py-4 text-right text-lg font-bold text-slate-900">
                  {formatCurrency(order.grandTotal)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};

export default OrderDetailsPage;
