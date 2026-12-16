import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";
import FormInput from "./FormInput";
import SelectInput from "./SelectInput";

const INITIAL_STATE = {
  productCode: "",
  productName: "",
  unitPrice: "",
  availableStock: "",
  status: "Active",
};

const ProductForm = ({
  initialValues = null,
  onSubmit,
  isSubmitting = false,
  submitLabel = "Save Product",
}) => {
  const [formData, setFormData] = useState(INITIAL_STATE);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (initialValues) {
      setFormData({
        productCode: initialValues.productCode ?? "",
        productName: initialValues.productName ?? "",
        unitPrice: initialValues.unitPrice ?? "",
        availableStock: initialValues.availableStock ?? "",
        status: initialValues.status ?? "Active",
      });
    }
  }, [initialValues]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validate = () => {
    const nextErrors = {};

    if (!formData.productCode.trim()) {
      nextErrors.productCode = "Product code is required";
    } else if (formData.productCode.trim().length > 50) {
      nextErrors.productCode = "Product code cannot exceed 50 characters";
    }

    if (!formData.productName.trim()) {
      nextErrors.productName = "Product name is required";
    } else if (formData.productName.trim().length > 150) {
      nextErrors.productName = "Product name cannot exceed 150 characters";
    }

    const price = Number(formData.unitPrice);
    if (formData.unitPrice === "" || formData.unitPrice === null) {
      nextErrors.unitPrice = "Unit price is required";
    } else if (!Number.isFinite(price) || price <= 0) {
      nextErrors.unitPrice = "Unit price must be greater than zero";
    }

    const stock = Number(formData.availableStock);
    if (formData.availableStock === "" || formData.availableStock === null) {
      nextErrors.availableStock = "Available stock is required";
    } else if (!Number.isInteger(stock) || stock < 0) {
      nextErrors.availableStock =
        "Available stock must be a non-negative whole number";
    }

    if (!["Active", "Inactive"].includes(formData.status)) {
      nextErrors.status = "Status must be Active or Inactive";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const result = await onSubmit({
      productCode: formData.productCode.trim(),
      productName: formData.productName.trim(),
      unitPrice: Number(formData.unitPrice),
      availableStock: Number(formData.availableStock),
      status: formData.status,
    });

    if (result?.fieldErrors) {
      setErrors((prev) => ({ ...prev, ...result.fieldErrors }));
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-2xs"
    >
      {initialValues && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
          <div>
            <span className="block text-xs font-medium text-slate-500">
              System Product ID
            </span>
            <span className="font-mono text-sm font-semibold text-slate-900">
              {initialValues.productId || "Not assigned (legacy record)"}
            </span>
          </div>
          <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
            Read-only
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <FormInput
          label="Product Code"
          name="productCode"
          value={formData.productCode}
          onChange={handleChange}
          placeholder="e.g., LAP-001"
          error={errors.productCode}
          required
          hint="Must be unique across all products"
        />

        <SelectInput
          label="Status"
          name="status"
          value={formData.status}
          onChange={handleChange}
          placeholder=""
          options={[
            { value: "Active", label: "Active" },
            { value: "Inactive", label: "Inactive" },
          ]}
          error={errors.status}
          required
        />

        <div className="sm:col-span-2">
          <FormInput
            label="Product Name"
            name="productName"
            value={formData.productName}
            onChange={handleChange}
            placeholder="e.g., Ergonomic Wireless Keyboard"
            error={errors.productName}
            required
          />
        </div>

        <FormInput
          label="Unit Price ($)"
          name="unitPrice"
          type="number"
          min="0.01"
          step="0.01"
          value={formData.unitPrice}
          onChange={handleChange}
          placeholder="0.00"
          error={errors.unitPrice}
          required
        />

        <FormInput
          label="Available Stock"
          name="availableStock"
          type="number"
          min="0"
          step="1"
          value={formData.availableStock}
          onChange={handleChange}
          placeholder="0"
          error={errors.availableStock}
          required
        />
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
        <Link
          to="/products"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Products
        </Link>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white shadow-2xs hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {isSubmitting ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
};

export default ProductForm;
