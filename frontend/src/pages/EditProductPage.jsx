import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getProductById, updateProduct } from '../services/productService';
import { useNotification } from '../context/NotificationContext';
import { getErrorMessage } from '../utils/formatters';
import ProductForm from '../components/ProductForm';
import LoadingSpinner from '../components/LoadingSpinner';

const EditProductPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { notifySuccess, notifyError } = useNotification();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let mounted = true;
    const fetchProduct = async () => {
      try {
        setLoading(true);
        const res = await getProductById(id);
        if (mounted) {
          setProduct(res.data);
        }
      } catch (error) {
        if (mounted) {
          notifyError(getErrorMessage(error, 'Failed to load product details'));
          navigate('/products');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchProduct();
    return () => {
      mounted = false;
    };
  }, [id, navigate, notifyError]);

  const handleSubmit = async (payload) => {
    try {
      setIsSubmitting(true);
      await updateProduct(id, payload);
      notifySuccess('Product updated successfully');
      navigate('/products');
      return null;
    } catch (error) {
      notifyError(getErrorMessage(error, 'Failed to update product'));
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
    return <LoadingSpinner label="Loading product..." fullHeight />;
  }

  return (
    <ProductForm
      initialValues={product}
      onSubmit={handleSubmit}
      isSubmitting={isSubmitting}
      submitLabel="Update Product"
    />
  );
};

export default EditProductPage;
