import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getCustomerById, updateCustomer } from '../services/customerService';
import { useNotification } from '../context/NotificationContext';
import { getErrorMessage } from '../utils/formatters';
import CustomerForm from '../components/CustomerForm';
import LoadingSpinner from '../components/LoadingSpinner';

const EditCustomerPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { notifySuccess, notifyError } = useNotification();

  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let mounted = true;
    const fetchCustomer = async () => {
      try {
        setLoading(true);
        const res = await getCustomerById(id);
        if (mounted) {
          setCustomer(res.data);
        }
      } catch (error) {
        if (mounted) {
          notifyError(getErrorMessage(error, 'Failed to load customer details'));
          navigate('/customers');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchCustomer();
    return () => {
      mounted = false;
    };
  }, [id, navigate, notifyError]);

  const handleSubmit = async (payload) => {
    try {
      setIsSubmitting(true);
      await updateCustomer(id, payload);
      notifySuccess('Customer updated successfully');
      navigate('/customers');
      return null;
    } catch (error) {
      notifyError(getErrorMessage(error, 'Failed to update customer'));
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

  if (loading) {
    return <LoadingSpinner label="Loading customer..." fullHeight />;
  }

  return (
    <CustomerForm
      initialValues={customer}
      onSubmit={handleSubmit}
      isSubmitting={isSubmitting}
      submitLabel="Update Customer"
    />
  );
};

export default EditCustomerPage;
