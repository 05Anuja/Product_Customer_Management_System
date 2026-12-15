import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createCustomer } from '../services/customerService';
import { useNotification } from '../context/NotificationContext';
import { getErrorMessage } from '../utils/formatters';
import CustomerForm from '../components/CustomerForm';

const AddCustomerPage = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const { notifySuccess, notifyError } = useNotification();

  const handleSubmit = async (payload) => {
    try {
      setIsSubmitting(true);
      await createCustomer(payload);
      notifySuccess('Customer created successfully');
      navigate('/customers');
      return null;
    } catch (error) {
      notifyError(getErrorMessage(error, 'Failed to create customer'));
      const apiErrors = error?.response?.data?.errors;
      if (Array.isArray(apiErrors)) {
        const fieldErrors = {};
        apiErrors.forEach((e) => {
          if (e.field) fieldErrors[e.field] = e.message;
        });
        return { fieldErrors };
      }
      return null;
    } finally {
      setIsSubmitting(false);
    }
  };

  return <CustomerForm onSubmit={handleSubmit} isSubmitting={isSubmitting} submitLabel="Create Customer" />;
};

export default AddCustomerPage;
