const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const Counter = require('../models/Counter');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegex } = require('../utils/regex');
const { calculateLineTotal, calculateGrandTotal } = require('../utils/currency');
const { validateOrderPayload } = require('../validators/orderValidator');

const generateOrderNumber = async (session = null) => {
  const counter = await Counter.findOneAndUpdate(
    { _id: 'orderNumber' },
    { $inc: { seq: 1 } },
    { upsert: true, new: true, ...(session ? { session } : {}) }
  );

  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `ORD-${yyyy}${mm}${dd}-${String(counter.seq).padStart(4, '0')}`;
};

const isTransactionUnsupportedError = (error) => {
  const message = error?.message || '';
  return (
    error?.code === 20 ||
    message.includes('Transaction numbers are only allowed on a replica set member or mongos') ||
    message.includes('does not support transactions')
  );
};

/**
 * Core order creation routine. Uses a Mongoose session when transactions are supported;
 * otherwise performs atomic conditional stock deductions with full rollback on failure.
 */
const processOrderCreation = async (validatedPayload, session = null) => {
  const { customer: customerId, items } = validatedPayload;

  const customerQuery = Customer.findById(customerId);
  if (session) customerQuery.session(session);
  const customer = await customerQuery;

  if (!customer) {
    throw new AppError('Selected customer does not exist', 404);
  }
  if (customer.status !== 'Active') {
    throw new AppError('Inactive customers cannot be selected for new orders', 400);
  }

  const productIds = items.map((item) => item.product);
  const productsQuery = Product.find({ _id: { $in: productIds } });
  if (session) productsQuery.session(session);
  const products = await productsQuery;

  const productMap = new Map(products.map((p) => [String(p._id), p]));

  // Pre-validate existence, active status, and available stock before deducting anything
  for (const item of items) {
    const product = productMap.get(item.product);
    if (!product) {
      throw new AppError('One or more selected products do not exist', 404);
    }
    if (product.status !== 'Active') {
      throw new AppError(
        `Product "${product.productName}" is inactive and cannot be added to an order`,
        400
      );
    }
    if (item.quantity > product.availableStock) {
      throw new AppError(
        `Insufficient stock for "${product.productName}". Available: ${product.availableStock}, Requested: ${item.quantity}`,
        400
      );
    }
  }

  const deductedItems = [];
  const orderItems = [];

  try {
    for (const item of items) {
      const product = productMap.get(item.product);

      // Atomic conditional stock deduction prevents negative stock under concurrency
      const updatedProduct = await Product.findOneAndUpdate(
        {
          _id: product._id,
          status: 'Active',
          availableStock: { $gte: item.quantity },
        },
        { $inc: { availableStock: -item.quantity } },
        { new: true, ...(session ? { session } : {}) }
      );

      if (!updatedProduct) {
        throw new AppError(
          `Insufficient stock or inactive status for "${product.productName}". Please refresh and try again.`,
          409
        );
      }

      deductedItems.push({ productId: product._id, quantity: item.quantity });

      const unitPrice = product.unitPrice;
      const lineTotal = calculateLineTotal(item.quantity, unitPrice);

      orderItems.push({
        product: product._id,
        productCode: product.productCode,
        productName: product.productName,
        quantity: item.quantity,
        unitPrice,
        lineTotal,
      });
    }

    const grandTotal = calculateGrandTotal(orderItems);
    const orderNumber = await generateOrderNumber();

    const [createdOrder] = await Order.create(
      [
        {
          orderNumber,
          customer: customer._id,
          orderDate: new Date(),
          items: orderItems,
          grandTotal,
        },
      ],
      session ? { session } : {}
    );

    return createdOrder._id;
  } catch (error) {
    // Compensating rollback when running without a multi-document transaction
    if (!session && deductedItems.length > 0) {
      await Promise.allSettled(
        deductedItems.map((deducted) =>
          Product.updateOne(
            { _id: deducted.productId },
            { $inc: { availableStock: deducted.quantity } }
          )
        )
      );
    }
    throw error;
  }
};

const isTransientTransactionError = (error) => {
  return (
    error?.code === 112 ||
    error?.hasErrorLabel?.('TransientTransactionError') ||
    error?.errorLabelSet?.has?.('TransientTransactionError')
  );
};

// POST /api/orders
const createOrder = asyncHandler(async (req, res) => {
  const validatedPayload = validateOrderPayload(req.body);

  let createdOrderId;
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const session = await mongoose.startSession();
    try {
      session.startTransaction();
      createdOrderId = await processOrderCreation(validatedPayload, session);
      await session.commitTransaction();
      break;
    } catch (error) {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }

      if (isTransactionUnsupportedError(error)) {
        createdOrderId = await processOrderCreation(validatedPayload, null);
        break;
      }

      if (isTransientTransactionError(error) && attempt < maxAttempts) {
        continue;
      }

      if (isTransientTransactionError(error)) {
        throw new AppError(
          'Order could not be completed due to a concurrent update. Please try again.',
          409
        );
      }

      throw error;
    } finally {
      await session.endSession();
    }
  }

  const populatedOrder = await Order.findById(createdOrderId)
    .populate('customer', 'customerName email mobileNumber address status')
    .populate('items.product', 'productCode productName status');

  res.status(201).json({
    success: true,
    message: 'Order created successfully',
    data: populatedOrder,
  });
});

// GET /api/orders
const getOrders = asyncHandler(async (req, res) => {
  const { search = '', startDate = '', endDate = '', page = 1, limit = 10 } = req.query;

  const filter = {};

  if (search && String(search).trim()) {
    const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
    const matchingCustomers = await Customer.find({
      $or: [{ customerName: regex }, { email: regex }],
    }).select('_id');

    const customerIds = matchingCustomers.map((c) => c._id);
    filter.$or = [{ orderNumber: regex }, { customer: { $in: customerIds } }];
  }

  if (startDate || endDate) {
    filter.orderDate = {};
    if (startDate) {
      const start = new Date(startDate);
      if (!Number.isNaN(start.getTime())) {
        filter.orderDate.$gte = start;
      }
    }
    if (endDate) {
      const end = new Date(endDate);
      if (!Number.isNaN(end.getTime())) {
        end.setHours(23, 59, 59, 999);
        filter.orderDate.$lte = end;
      }
    }
    if (Object.keys(filter.orderDate).length === 0) {
      delete filter.orderDate;
    }
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (pageNum - 1) * limitNum;

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('customer', 'customerName email mobileNumber')
      .sort({ orderDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Order.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: orders,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});

// GET /api/orders/:id
const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('customer', 'customerName email mobileNumber address status')
    .populate('items.product', 'productCode productName status availableStock');

  if (!order) {
    throw new AppError('Order not found', 404);
  }

  res.status(200).json({
    success: true,
    data: order,
  });
});

module.exports = {
  createOrder,
  getOrders,
  getOrderById,
};
