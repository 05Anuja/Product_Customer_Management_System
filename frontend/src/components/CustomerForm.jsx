import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import FormInput from './FormInput';
import SelectInput from './SelectInput';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const INITIAL_STATE = {
  customerName: '',
  email: '',
  mobileNumber: '',
  address: '',
  status: 'Active',
};

const CustomerForm = ({
  initialValues = null,
  onSubmit,
  isSubmitting = false,
  submitLabel = 'Save Customer',
}) => {
  const [formData, setFormData] = useState(INITIAL_STATE);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (initialValues) {
      setFormData({
        customerName: initialValues.customerName ?? '',
        email: initialValues.email ?? '',
        mobileNumber: initialValues.mobileNumber ?? '',
        address: initialValues.address ?? '',
        status: initialValues.status ?? 'Active',
      });
    }
  }, [initialValues]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const nextErrors = {};

    if (!formData.customerName.trim()) {
      nextErrors.customerName = 'Customer name is required';
    } else if (formData.customerName.trim().length > 150) {
      nextErrors.customerName = 'Customer name cannot exceed 150 characters';
    }

    const email = formData.email.trim();
    if (!email) {
      nextErrors.email = 'Email address is required';
    } else if (!EMAIL_REGEX.test(email)) {
      nextErrors.email = 'Please enter a valid email address';
    }

    const mobile = formData.mobileNumber.trim();
    const digits = mobile.replace(/[\s\-()]/g, '');
    if (!mobile) {
      nextErrors.mobileNumber = 'Mobile number is required';
    } else if (!/^\+?[0-9]{10,15}$/.test(digits)) {
      nextErrors.mobileNumber = 'Enter a valid mobile number (10 to 15 digits)';
    }

    if (!formData.address.trim()) {
      nextErrors.address = 'Address is required';
    } else if (formData.address.trim().length > 500) {
      nextErrors.address = 'Address cannot exceed 500 characters';
    }

    if (!['Active', 'Inactive'].includes(formData.status)) {
      nextErrors.status = 'Status must be Active or Inactive';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const result = await onSubmit({
      customerName: formData.customerName.trim(),
      email: formData.email.trim().toLowerCase(),
      mobileNumber: formData.mobileNumber.trim(),
      address: formData.address.trim(),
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
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <FormInput
          label="Customer Name"
          name="customerName"
          value={formData.customerName}
          onChange={handleChange}
          placeholder="e.g., Sophia Carter"
          error={errors.customerName}
          required
        />

        <SelectInput
          label="Status"
          name="status"
          value={formData.status}
          onChange={handleChange}
          placeholder=""
          options={[
            { value: 'Active', label: 'Active' },
            { value: 'Inactive', label: 'Inactive' },
          ]}
          error={errors.status}
          required
        />

        <FormInput
          label="Email Address"
          name="email"
          type="email"
          value={formData.email}
          onChange={handleChange}
          placeholder="name@company.com"
          error={errors.email}
          required
        />

        <FormInput
          label="Mobile Number"
          name="mobileNumber"
          type="tel"
          value={formData.mobileNumber}
          onChange={handleChange}
          placeholder="+1 415 890 3412"
          error={errors.mobileNumber}
          required
        />

        <div className="sm:col-span-2">
          <FormInput
            label="Address"
            name="address"
            value={formData.address}
            onChange={handleChange}
            placeholder="Street, city, state, postal code"
            error={errors.address}
            multiline
            rows={3}
            required
          />
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
        <Link
          to="/customers"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Customers
        </Link>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white shadow-2xs hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {isSubmitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
};

export default CustomerForm;
