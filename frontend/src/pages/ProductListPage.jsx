import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { deleteProduct, getProducts } from "../services/productService";
import { useNotification } from "../context/NotificationContext";
import useDebounce from "../hooks/useDebounce";
import { formatCurrency } from "../utils/currency";
import { getErrorMessage } from "../utils/formatters";
import DataTable from "../components/DataTable";
import SearchBar from "../components/SearchBar";
import StatusBadge from "../components/StatusBadge";
import ConfirmModal from "../components/ConfirmModal";

const ProductListPage = () => {
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const debouncedSearch = useDebounce(search, 350);
  const { notifySuccess, notifyError } = useNotification();

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getProducts({
        search: debouncedSearch,
        status: statusFilter,
        page,
        limit: 10,
      });
      setProducts(res.data || []);
      setPagination(res.pagination || null);
    } catch (error) {
      notifyError(getErrorMessage(error, "Failed to fetch products"));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, page, notifyError]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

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
      await deleteProduct(deleteTarget._id);
      notifySuccess(
        `Product "${deleteTarget.productName}" deleted successfully`,
      );
      setDeleteTarget(null);
      fetchProducts();
    } catch (error) {
      notifyError(getErrorMessage(error, "Failed to delete product"));
    } finally {
      setIsDeleting(false);
    }
  };

  const columns = [
    {
      key: "productId",
      header: "Product ID",
      render: (row) => (
        <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-600/15">
          {row.productId || "—"}
        </span>
      ),
    },
    {
      key: "productCode",
      header: "Product Code",
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-slate-800">
          {row.productCode}
        </span>
      ),
    },
    {
      key: "productName",
      header: "Product Name",
      render: (row) => (
        <span className="font-medium text-slate-900">{row.productName}</span>
      ),
    },
    {
      key: "unitPrice",
      header: "Unit Price",
      align: "right",
      render: (row) => (
        <span className="font-medium">{formatCurrency(row.unitPrice)}</span>
      ),
    },
    {
      key: "availableStock",
      header: "Available Stock",
      align: "right",
      render: (row) => (
        <span
          className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${
            row.availableStock === 0
              ? "bg-rose-50 text-rose-700"
              : row.availableStock <= 10
                ? "bg-amber-50 text-amber-700"
                : "bg-slate-100 text-slate-700"
          }`}
        >
          {row.availableStock}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <Link
            to={`/products/${row._id}/edit`}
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
            placeholder="Search by product ID, code, or name..."
          />
          <select
            value={statusFilter}
            onChange={handleStatusChange}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:w-44"
            aria-label="Filter products by status"
          >
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <Link
          to="/products/new"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-2xs hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </Link>
      </div>

      <DataTable
        columns={columns}
        data={products}
        loading={loading}
        pagination={pagination}
        onPageChange={setPage}
        emptyTitle="No products found"
        emptyDescription="No products match your current search or filter. Add a new product to get started."
        emptyAction={
          <Link
            to="/products/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </Link>
        }
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Product"
        message={`Are you sure you want to delete "${deleteTarget?.productName}" (${
          deleteTarget?.productId ? `${deleteTarget.productId} / ` : ""
        }${deleteTarget?.productCode})? This action cannot be undone.`}
        confirmText="Delete Product"
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default ProductListPage;
