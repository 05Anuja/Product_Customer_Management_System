const Customer = require('../models/Customer');
const Order = require('../models/Order');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegex } = require('../utils/regex');
const { validateCustomerPayload } = require('../validators/customerValidator');

// POST /api/customers
const createCustomer = asyncHandler(async (req, res) => {
  const payload = validateCustomerPayload(req.body);
  const customer = await Customer.create(payload);

  res.status(201).json({
    success: true,
    message: 'Customer created successfully',
    data: customer,
  });
});

// GET /api/customers
const getCustomers = asyncHandler(async (req, res) => {
  const { search = '', status = '', page = 1, limit = 10, all = 'false' } = req.query;

  const filter = {};
  if (status && ['Active', 'Inactive'].includes(status)) {
    filter.status = status;
  }

  if (search && String(search).trim()) {
    const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
    filter.$or = [{ customerName: regex }, { email: regex }, { mobileNumber: regex }];
  }

  const fetchAll = String(all).toLowerCase() === 'true';
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = fetchAll ? 1000 : Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const skip = fetchAll ? 0 : (pageNum - 1) * limitNum;

  const [customers, total] = await Promise.all([
    Customer.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Customer.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: customers,
    pagination: {
      total,
      page: fetchAll ? 1 : pageNum,
      limit: fetchAll ? total || limitNum : limitNum,
      totalPages: fetchAll ? 1 : Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});

// GET /api/customers/:id
const getCustomerById = asyncHandler(async (req, res) => {
  const customer = await Customer.findById(req.params.id);
  if (!customer) {
    throw new AppError('Customer not found', 404);
  }

  res.status(200).json({
    success: true,
    data: customer,
  });
});

// PUT /api/customers/:id
const updateCustomer = asyncHandler(async (req, res) => {
  const existingCustomer = await Customer.findById(req.params.id);
  if (!existingCustomer) {
    throw new AppError('Customer not found', 404);
  }

  const payload = validateCustomerPayload(req.body);

  existingCustomer.customerName = payload.customerName;
  existingCustomer.email = payload.email;
  existingCustomer.mobileNumber = payload.mobileNumber;
  existingCustomer.address = payload.address;
  existingCustomer.status = payload.status;

  const updatedCustomer = await existingCustomer.save();

  res.status(200).json({
    success: true,
    message: 'Customer updated successfully',
    data: updatedCustomer,
  });
});

// DELETE /api/customers/:id
const deleteCustomer = asyncHandler(async (req, res) => {
  const customer = await Customer.findById(req.params.id);
  if (!customer) {
    throw new AppError('Customer not found', 404);
  }

  const isReferenced = await Order.exists({ customer: req.params.id });
  if (isReferenced) {
    throw new AppError(
      'Cannot delete customer because they have existing orders. You can mark them as Inactive instead.',
      409
    );
  }

  await customer.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Customer deleted successfully',
    data: { _id: req.params.id },
  });
});

module.exports = {
  createCustomer,
  getCustomers,
  getCustomerById,
  updateCustomer,
  deleteCustomer,
};
