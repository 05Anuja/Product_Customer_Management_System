const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

const validateOrderPayload = (body) => {
  const errors = [];
  const { customer, items } = body;

  if (!customer || !mongoose.Types.ObjectId.isValid(customer)) {
    errors.push({ field: 'customer', message: 'Please select a valid customer' });
  }

  if (!Array.isArray(items) || items.length === 0) {
    errors.push({ field: 'items', message: 'An order must contain at least one product' });
  } else {
    const seenProducts = new Set();

    items.forEach((item, index) => {
      const productId = item?.product;
      if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
        errors.push({
          field: `items[${index}].product`,
          message: `Item #${index + 1}: Please select a valid product`,
        });
      } else {
        const key = String(productId);
        if (seenProducts.has(key)) {
          errors.push({
            field: `items[${index}].product`,
            message: 'The same product cannot be added more than once in an order',
          });
        }
        seenProducts.add(key);
      }

      const qty = Number(item?.quantity);
      if (item?.quantity === undefined || item?.quantity === null || item?.quantity === '') {
        errors.push({
          field: `items[${index}].quantity`,
          message: `Item #${index + 1}: Quantity is required`,
        });
      } else if (!Number.isInteger(qty) || qty <= 0) {
        errors.push({
          field: `items[${index}].quantity`,
          message: `Item #${index + 1}: Quantity must be a whole number greater than zero`,
        });
      }
    });
  }

  if (errors.length > 0) {
    throw new AppError(errors[0].message, 400, errors);
  }

  return {
    customer: String(customer),
    items: items.map((item) => ({
      product: String(item.product),
      quantity: Number(item.quantity),
    })),
  };
};

module.exports = {
  validateOrderPayload,
};
