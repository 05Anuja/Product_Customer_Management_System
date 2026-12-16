import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createProduct } from '../services/productService';
import { useNotification } from '../context/NotificationContext';
import { getErrorMessage } from '../utils/formatters';
import ProductForm from '../components/ProductForm';

const AddProductPage = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const { notifySuccess, notifyError } = useNotification();

  const handleSubmit = async (payload) => {
    try {
      setIsSubmitting(true);
      const res = await createProduct(payload);
      const generatedId = res?.data?.productId;
      notifySuccess(
        generatedId
          ? `Product ${generatedId} created successfully`
          : 'Product created successfully'
      );
      navigate('/products');
      return null;
    } catch (error) {
      notifyError(getErrorMessage(error, 'Failed to create product'));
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

  return <ProductForm onSubmit={handleSubmit} isSubmitting={isSubmitting} submitLabel="Create Product" />;
};

export default AddProductPage;
