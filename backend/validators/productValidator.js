const AppError = require('../utils/AppError');
const { roundCurrency } = require('../utils/currency');

const VALID_STATUSES = ['Active', 'Inactive'];

const validateProductPayload = (body) => {
  const errors = [];
  const { productCode, productName, unitPrice, availableStock, status } = body;

  if (!productCode || !String(productCode).trim()) {
    errors.push({ field: 'productCode', message: 'Product code is required' });
  } else if (String(productCode).trim().length > 50) {
    errors.push({ field: 'productCode', message: 'Product code cannot exceed 50 characters' });
  }

  if (!productName || !String(productName).trim()) {
    errors.push({ field: 'productName', message: 'Product name is required' });
  } else if (String(productName).trim().length > 150) {
    errors.push({ field: 'productName', message: 'Product name cannot exceed 150 characters' });
  }

  const parsedPrice = Number(unitPrice);
  if (unitPrice === undefined || unitPrice === null || unitPrice === '') {
    errors.push({ field: 'unitPrice', message: 'Unit price is required' });
  } else if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
    errors.push({ field: 'unitPrice', message: 'Unit price must be greater than zero' });
  }

  const parsedStock = Number(availableStock);
  if (availableStock === undefined || availableStock === null || availableStock === '') {
    errors.push({ field: 'availableStock', message: 'Available stock is required' });
  } else if (!Number.isInteger(parsedStock) || parsedStock < 0) {
    errors.push({
      field: 'availableStock',
      message: 'Available stock must be a non-negative whole number',
    });
  }

  const normalizedStatus = status || 'Active';
  if (!VALID_STATUSES.includes(normalizedStatus)) {
    errors.push({ field: 'status', message: 'Status must be Active or Inactive' });
  }

  if (errors.length > 0) {
    throw new AppError(errors[0].message, 400, errors);
  }

  return {
    productCode: String(productCode).trim(),
    productName: String(productName).trim(),
    unitPrice: roundCurrency(parsedPrice),
    availableStock: parsedStock,
    status: normalizedStatus,
  };
};

module.exports = {
  validateProductPayload,
};
