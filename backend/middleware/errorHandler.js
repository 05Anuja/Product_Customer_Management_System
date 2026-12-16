const AppError = require('../utils/AppError');

const notFound = (req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = err.errors || null;

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    const duplicateFields = Object.keys(err.keyValue || {});
    if (duplicateFields.includes('productCode')) {
      message = `Product code "${err.keyValue.productCode}" already exists`;
      errors = [{ field: 'productCode', message }];
    } else if (duplicateFields.includes('productId')) {
      message = `Product ID "${err.keyValue.productId}" already exists`;
    } else if (duplicateFields.includes('orderNumber')) {
      message = 'Order number conflict occurred, please retry';
    } else {
      const field = duplicateFields[0] || 'record';
      message = `Duplicate value for ${field}`;
    }
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    const validationErrors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = validationErrors[0]?.message || 'Validation failed';
    errors = validationErrors;
  }

  if (process.env.NODE_ENV !== 'test' && statusCode >= 500) {
    console.error('Unhandled server error:', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
  });
};

module.exports = {
  notFound,
  errorHandler,
};
