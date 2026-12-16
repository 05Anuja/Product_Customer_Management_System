import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, ShoppingBag, AlertCircle } from 'lucide-react';
import { getCustomers } from '../services/customerService';
import { getProducts } from '../services/productService';
import { createOrder } from '../services/orderService';
import { useNotification } from '../context/NotificationContext';
import {
  calculateGrandTotal,
  calculateLineTotal,
  formatCurrency,
} from '../utils/currency';
import { getErrorMessage } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import SelectInput from '../components/SelectInput';

const createEmptyRow = () => ({
  rowId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  productId: '',
  quantity: 1,
});

const CreateOrderPage = () => {
  const navigate = useNavigate();
  const { notifySuccess, notifyError } = useNotification();

  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [items, setItems] = useState([createEmptyRow()]);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    let mounted = true;
    const loadMasterData = async () => {
      try {
        setLoading(true);
        const [customersRes, productsRes] = await Promise.all([
          getCustomers({ status: 'Active', all: 'true' }),
          getProducts({ status: 'Active', all: 'true' }),
        ]);

        if (mounted) {
          setCustomers(customersRes.data || []);
          setProducts(productsRes.data || []);
        }
      } catch (error) {
        if (mounted) {
          notifyError(getErrorMessage(error, 'Failed to load active customers and products'));
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadMasterData();
    return () => {
      mounted = false;
    };
  }, [notifyError]);

  const productMap = useMemo(
    () => new Map(products.map((p) => [p._id, p])),
    [products]
  );

  const selectedCustomer = useMemo(
    () => customers.find((c) => c._id === selectedCustomerId) || null,
    [customers, selectedCustomerId]
  );

  const selectedProductIds = useMemo(
    () => new Set(items.map((item) => item.productId).filter(Boolean)),
    [items]
  );

  const computedRows = useMemo(() => {
    return items.map((row) => {
      const product = productMap.get(row.productId) || null;
      const unitPrice = product ? product.unitPrice : 0;
      const qty = Number(row.quantity);
      const lineTotal = product && Number.isInteger(qty) && qty > 0
        ? calculateLineTotal(qty, unitPrice)
        : 0;
      return {
        ...row,
        product,
        unitPrice,
        lineTotal,
      };
    });
  }, [items, productMap]);

  const grandTotal = useMemo(
    () => calculateGrandTotal(computedRows),
    [computedRows]
  );

  const handleProductChange = (rowId, productId) => {
    setItems((prev) =>
      prev.map((row) =>
        row.rowId === rowId
          ? { ...row, productId, quantity: row.quantity > 0 ? row.quantity : 1 }
          : row
      )
    );
    setErrors((prev) => ({ ...prev, items: '', [`row-${rowId}`]: '' }));
  };

  const handleQuantityChange = (rowId, rawValue) => {
    const parsed = rawValue === '' ? '' : parseInt(rawValue, 10);
    setItems((prev) =>
      prev.map((row) =>
        row.rowId === rowId ? { ...row, quantity: Number.isNaN(parsed) ? '' : parsed } : row
      )
    );
    setErrors((prev) => ({ ...prev, items: '', [`row-${rowId}`]: '' }));
  };

  const handleAddRow = () => {
    setItems((prev) => [...prev, createEmptyRow()]);
  };

  const handleRemoveRow = (rowId) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((row) => row.rowId !== rowId));
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy[`row-${rowId}`];
      return copy;
    });
  };

  const validateOrder = () => {
    const nextErrors = {};

    if (!selectedCustomerId) {
      nextErrors.customer = 'Please select an active customer';
    }

    if (items.length === 0) {
      nextErrors.items = 'An order must contain at least one product';
    }

    const seenProducts = new Set();
    items.forEach((row) => {
      const product = productMap.get(row.productId);
      if (!row.productId || !product) {
        nextErrors[`row-${row.rowId}`] = 'Please select a product';
        return;
      }

      if (seenProducts.has(row.productId)) {
        nextErrors[`row-${row.rowId}`] = 'Duplicate product is not allowed in the same order';
        return;
      }
      seenProducts.add(row.productId);

      const qty = Number(row.quantity);
      if (row.quantity === '' || !Number.isInteger(qty) || qty <= 0) {
        nextErrors[`row-${row.rowId}`] = 'Quantity must be a whole number greater than zero';
        return;
      }

      if (qty > product.availableStock) {
        nextErrors[`row-${row.rowId}`] = `Requested quantity (${qty}) exceeds available stock (${product.availableStock})`;
      }
    });

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateOrder()) {
      notifyError('Please fix the validation errors before saving the order');
      return;
    }

    try {
      setIsSubmitting(true);
      const payload = {
        customer: selectedCustomerId,
        items: items.map((row) => ({
          product: row.productId,
          quantity: Number(row.quantity),
        })),
      };

      const res = await createOrder(payload);
      notifySuccess(`Order ${res.data.orderNumber} created successfully`);
      navigate(`/orders/${res.data._id}`);
    } catch (error) {
      notifyError(getErrorMessage(error, 'Failed to create order'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading active customers and products..." fullHeight />;
  }

  const availableInStockCount = products.filter((p) => p.availableStock > 0).length;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {/* Customer Selection */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-slate-900">1. Customer Information</h2>
          <p className="text-xs text-slate-500">Only active customers can be selected for orders</p>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <SelectInput
            label="Select Active Customer"
            name="customer"
            value={selectedCustomerId}
            onChange={(e) => {
              setSelectedCustomerId(e.target.value);
              if (errors.customer) setErrors((prev) => ({ ...prev, customer: '' }));
            }}
            placeholder="Choose a customer..."
            options={customers.map((c) => ({
              value: c._id,
              label: `${c.customerName} (${c.email})`,
            }))}
            error={errors.customer}
            required
          />

          {selectedCustomer && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
              <p className="font-semibold text-slate-900">{selectedCustomer.customerName}</p>
              <p className="mt-1">Email: {selectedCustomer.email}</p>
              <p>Mobile: {selectedCustomer.mobileNumber}</p>
              <p className="mt-0.5 truncate" title={selectedCustomer.address}>
                Address: {selectedCustomer.address}
              </p>
            </div>
          )}
        </div>

        {customers.length === 0 && (
          <div className="mt-3 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              No active customers found.{' '}
              <Link to="/customers/new" className="font-semibold underline">
                Add an active customer
              </Link>{' '}
              first.
            </span>
          </div>
        )}
      </section>

      {/* Order Items */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">2. Order Products</h2>
            <p className="text-xs text-slate-500">
              Add active products. Duplicate products are prevented and stock is validated live.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddRow}
            disabled={items.length >= availableInStockCount && availableInStockCount > 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </button>
        </div>

        {errors.items && (
          <p className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {errors.items}
          </p>
        )}

        <div className="space-y-4">
          {computedRows.map((row, index) => {
            const rowError = errors[`row-${row.rowId}`];
            const maxQty = row.product ? row.product.availableStock : undefined;

            return (
              <div
                key={row.rowId}
                className={`rounded-lg border p-4 ${
                  rowError ? 'border-rose-300 bg-rose-50/30' : 'border-slate-200 bg-slate-50/50'
                }`}
              >
                <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
                  <div className="md:col-span-5">
                    <label className="mb-1.5 block text-xs font-medium text-slate-700">
                      Product #{index + 1} <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={row.productId}
                      onChange={(e) => handleProductChange(row.rowId, e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    >
                      <option value="">Select active product...</option>
                      {products.map((p) => {
                        const alreadyPickedElsewhere =
                          selectedProductIds.has(p._id) && row.productId !== p._id;
                        const outOfStock = p.availableStock <= 0;
                        return (
                          <option
                            key={p._id}
                            value={p._id}
                            disabled={alreadyPickedElsewhere || outOfStock}
                          >
                            {p.productId ? `${p.productId} · ` : ''}
                            {p.productCode} — {p.productName} ({formatCurrency(p.unitPrice)})
                            {outOfStock ? ' [Out of stock]' : ` [${p.availableStock} in stock]`}
                            {alreadyPickedElsewhere ? ' [Already added]' : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="mb-1.5 block text-xs font-medium text-slate-700">
                      Unit Price
                    </label>
                    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700">
                      {row.product ? formatCurrency(row.unitPrice) : '—'}
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <label className="mb-1.5 block text-xs font-medium text-slate-700">
                      Quantity {row.product ? `(Max ${row.product.availableStock})` : ''}
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={maxQty}
                      step="1"
                      value={row.quantity}
                      onChange={(e) => handleQuantityChange(row.rowId, e.target.value)}
                      disabled={!row.product}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:bg-slate-100"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="mb-1.5 block text-xs font-medium text-slate-700">
                      Line Total
                    </label>
                    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-right text-sm font-semibold text-slate-900">
                      {formatCurrency(row.lineTotal)}
                    </div>
                  </div>

                  <div className="flex justify-end md:col-span-1">
                    <button
                      type="button"
                      onClick={() => handleRemoveRow(row.rowId)}
                      disabled={items.length <= 1}
                      title={
                        items.length <= 1
                          ? 'At least one product row is required'
                          : 'Remove product'
                      }
                      className="inline-flex items-center justify-center rounded-lg border border-rose-200 bg-white p-2 text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {rowError && (
                  <p className="mt-2 text-xs font-medium text-rose-600">{rowError}</p>
                )}
              </div>
            );
          })}
        </div>

        {/* Summary & Actions */}
        <div className="mt-6 flex flex-col items-stretch justify-between gap-4 border-t border-slate-200 pt-5 sm:flex-row sm:items-center">
          <Link
            to="/orders"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Orders
          </Link>

          <div className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-center">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-5 py-2.5 text-right">
              <span className="block text-xs font-medium uppercase tracking-wider text-slate-500">
                Grand Total
              </span>
              <span className="text-xl font-bold text-slate-900">
                {formatCurrency(grandTotal)}
              </span>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || customers.length === 0 || products.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-2xs hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <ShoppingBag className="h-4 w-4" />
              {isSubmitting ? 'Saving Order...' : 'Save Order'}
            </button>
          </div>
        </div>
      </section>
    </form>
  );
};

export default CreateOrderPage;
