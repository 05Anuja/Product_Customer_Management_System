const AppError = require('../utils/AppError');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_STATUSES = ['Active', 'Inactive'];

const validateCustomerPayload = (body) => {
  const errors = [];
  const { customerName, email, mobileNumber, address, status } = body;

  if (!customerName || !String(customerName).trim()) {
    errors.push({ field: 'customerName', message: 'Customer name is required' });
  } else if (String(customerName).trim().length > 150) {
    errors.push({ field: 'customerName', message: 'Customer name cannot exceed 150 characters' });
  }

  const trimmedEmail = String(email || '').trim().toLowerCase();
  if (!trimmedEmail) {
    errors.push({ field: 'email', message: 'Email address is required' });
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.push({ field: 'email', message: 'Please enter a valid email address' });
  }

  const trimmedMobile = String(mobileNumber || '').trim();
  const normalizedDigits = trimmedMobile.replace(/[\s\-()]/g, '');
  if (!trimmedMobile) {
    errors.push({ field: 'mobileNumber', message: 'Mobile number is required' });
  } else if (!/^\+?[0-9]{10,15}$/.test(normalizedDigits)) {
    errors.push({
      field: 'mobileNumber',
      message: 'Please enter a valid mobile number (10 to 15 digits)',
    });
  }

  if (!address || !String(address).trim()) {
    errors.push({ field: 'address', message: 'Address is required' });
  } else if (String(address).trim().length > 500) {
    errors.push({ field: 'address', message: 'Address cannot exceed 500 characters' });
  }

  const normalizedStatus = status || 'Active';
  if (!VALID_STATUSES.includes(normalizedStatus)) {
    errors.push({ field: 'status', message: 'Status must be Active or Inactive' });
  }

  if (errors.length > 0) {
    throw new AppError(errors[0].message, 400, errors);
  }

  return {
    customerName: String(customerName).trim(),
    email: trimmedEmail,
    mobileNumber: trimmedMobile,
    address: String(address).trim(),
    status: normalizedStatus,
  };
};

module.exports = {
  validateCustomerPayload,
};
