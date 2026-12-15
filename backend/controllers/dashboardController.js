const Product = require('../models/Product');
const Customer = require('../models/Customer');
const Order = require('../models/Order');
const asyncHandler = require('../utils/asyncHandler');
const { roundCurrency } = require('../utils/currency');

// GET /api/dashboard/stats
const getDashboardStats = asyncHandler(async (req, res) => {
  const lowStockThreshold = Number(req.query.lowStockThreshold) || 10;

  const [
    totalProducts,
    activeProducts,
    totalCustomers,
    activeCustomers,
    totalOrders,
    revenueAgg,
    recentOrders,
    lowStockProducts,
  ] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments({ status: 'Active' }),
    Customer.countDocuments(),
    Customer.countDocuments({ status: 'Active' }),
    Order.countDocuments(),
    Order.aggregate([
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$grandTotal' },
        },
      },
    ]),
    Order.find()
      .populate('customer', 'customerName email')
      .sort({ orderDate: -1, createdAt: -1 })
      .limit(5),
    Product.find({ availableStock: { $lte: lowStockThreshold } })
      .sort({ availableStock: 1, productName: 1 })
      .limit(8),
  ]);

  const totalRevenue = roundCurrency(revenueAgg[0]?.totalRevenue || 0);

  res.status(200).json({
    success: true,
    data: {
      totalProducts,
      activeProducts,
      totalCustomers,
      activeCustomers,
      totalOrders,
      totalRevenue,
      recentOrders,
      lowStockProducts,
    },
  });
});

module.exports = {
  getDashboardStats,
};
