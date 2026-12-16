require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const Order = require('../models/Order');
const Counter = require('../models/Counter');
const { calculateLineTotal, calculateGrandTotal } = require('../utils/currency');
const { formatProductId, PRODUCT_COUNTER_ID } = require('../utils/productIdGenerator');

const sampleProducts = [
  {
    productCode: 'PRD-1001',
    productName: 'Ergonomic Wireless Keyboard',
    unitPrice: 79.99,
    availableStock: 45,
    status: 'Active',
  },
  {
    productCode: 'PRD-1002',
    productName: 'Precision Optical Mouse',
    unitPrice: 39.5,
    availableStock: 62,
    status: 'Active',
  },
  {
    productCode: 'PRD-1003',
    productName: '27-inch 4K IPS Monitor',
    unitPrice: 349.0,
    availableStock: 18,
    status: 'Active',
  },
  {
    productCode: 'PRD-1004',
    productName: 'USB-C Multiport Docking Station',
    unitPrice: 119.95,
    availableStock: 8,
    status: 'Active',
  },
  {
    productCode: 'PRD-1005',
    productName: 'Noise-Canceling Office Headset',
    unitPrice: 149.0,
    availableStock: 25,
    status: 'Active',
  },
  {
    productCode: 'PRD-1006',
    productName: 'Aluminum Laptop Riser Stand',
    unitPrice: 44.99,
    availableStock: 5,
    status: 'Active',
  },
  {
    productCode: 'PRD-1007',
    productName: '1TB NVMe Portable SSD',
    unitPrice: 109.5,
    availableStock: 34,
    status: 'Active',
  },
  {
    productCode: 'PRD-1008',
    productName: '1080p Autofocus Business Webcam',
    unitPrice: 69.0,
    availableStock: 29,
    status: 'Active',
  },
  {
    productCode: 'PRD-1009',
    productName: 'LED Desk Task Lamp',
    unitPrice: 34.25,
    availableStock: 52,
    status: 'Active',
  },
  {
    productCode: 'PRD-1010',
    productName: 'Braided Thunderbolt 4 Cable (2m)',
    unitPrice: 28.0,
    availableStock: 3,
    status: 'Active',
  },
  {
    productCode: 'PRD-1011',
    productName: 'VGA to HDMI Legacy Adapter',
    unitPrice: 19.99,
    availableStock: 12,
    status: 'Inactive',
  },
  {
    productCode: 'PRD-1012',
    productName: 'Wired PS/2 Mechanical Keypad',
    unitPrice: 24.5,
    availableStock: 0,
    status: 'Inactive',
  },
];

const sampleCustomers = [
  {
    customerName: 'Aarav Mehta',
    email: 'aarav.mehta@novatech.io',
    mobileNumber: '+91 98201 44510',
    address: '402 Horizon Tower, Bandra Kurla Complex, Mumbai 400051',
    status: 'Active',
  },
  {
    customerName: 'Sophia Carter',
    email: 'sophia.carter@bluepeak.com',
    mobileNumber: '+1 415 890 3412',
    address: '742 Market Street, Suite 300, San Francisco, CA 94103',
    status: 'Active',
  },
  {
    customerName: 'Liam OConnor',
    email: 'liam.oconnor@emeraldlogistics.ie',
    mobileNumber: '+353 87 441 9023',
    address: '18 St Stephen Green, Dublin 2, D02 XY12',
    status: 'Active',
  },
  {
    customerName: 'Priya Nair',
    email: 'priya.nair@veridianlabs.in',
    mobileNumber: '+91 98450 77231',
    address: '12th Main Road, Indiranagar, Bengaluru 560038',
    status: 'Active',
  },
  {
    customerName: 'Daniel Kim',
    email: 'daniel.kim@seoulcraft.co',
    mobileNumber: '+1 206 742 8891',
    address: '1200 Pine Street, Seattle, WA 98101',
    status: 'Active',
  },
  {
    customerName: 'Elena Rostova',
    email: 'elena.rostova@nordicdesign.eu',
    mobileNumber: '+49 170 482 1190',
    address: 'Friedrichstrasse 114, 10117 Berlin, Germany',
    status: 'Active',
  },
  {
    customerName: 'Marcus Johnson',
    email: 'marcus.j@apexretail.com',
    mobileNumber: '+1 312 609 4418',
    address: '233 S Wacker Drive, Chicago, IL 60606',
    status: 'Active',
  },
  {
    customerName: 'Ananya Sharma',
    email: 'ananya.sharma@crestworks.in',
    mobileNumber: '+91 99102 33845',
    address: 'Cyber Hub Phase 2, DLF City, Gurugram 122002',
    status: 'Active',
  },
  {
    customerName: 'Lucas Fernandez',
    email: 'lucas.f@solarismedia.es',
    mobileNumber: '+34 612 348 901',
    address: 'Paseo de la Castellana 89, 28046 Madrid, Spain',
    status: 'Active',
  },
  {
    customerName: 'Hannah Brooks',
    email: 'hannah.brooks@harborview.co.uk',
    mobileNumber: '+44 7700 900412',
    address: '25 Canada Square, Canary Wharf, London E14 5LB',
    status: 'Active',
  },
  {
    customerName: 'Vikram Desai',
    email: 'vikram.desai@oldbridge.in',
    mobileNumber: '+91 97654 11029',
    address: '14 MG Road, Camp, Pune 411001',
    status: 'Inactive',
  },
  {
    customerName: 'Claire Dubois',
    email: 'claire.dubois@atelierlumiere.fr',
    mobileNumber: '+33 6 45 78 90 12',
    address: '88 Avenue des Champs-Elysees, 75008 Paris, France',
    status: 'Inactive',
  },
];

const buildSampleOrder = (orderNumber, orderDate, customer, lineSpecs) => {
  const items = lineSpecs.map(({ product, quantity }) => ({
    product: product._id,
    productCode: product.productCode,
    productName: product.productName,
    quantity,
    unitPrice: product.unitPrice,
    lineTotal: calculateLineTotal(quantity, product.unitPrice),
  }));

  return {
    orderNumber,
    customer: customer._id,
    orderDate,
    items,
    grandTotal: calculateGrandTotal(items),
  };
};

const seedDatabase = async () => {
  try {
    await connectDB();

    await Promise.all([
      Order.deleteMany({}),
      Product.deleteMany({}),
      Customer.deleteMany({}),
      Counter.deleteMany({}),
    ]);

    const productsWithIds = sampleProducts.map((product, index) => ({
      ...product,
      productId: formatProductId(index + 1),
    }));

    const products = await Product.insertMany(productsWithIds);
    const customers = await Customer.insertMany(sampleCustomers);

    const now = new Date();
    const daysAgo = (days) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const datePrefix = `${yyyy}${mm}${dd}`;

    const sampleOrders = [
      buildSampleOrder(`ORD-${datePrefix}-0001`, daysAgo(4), customers[0], [
        { product: products[0], quantity: 2 },
        { product: products[1], quantity: 3 },
      ]),
      buildSampleOrder(`ORD-${datePrefix}-0002`, daysAgo(2), customers[1], [
        { product: products[2], quantity: 1 },
        { product: products[4], quantity: 2 },
      ]),
      buildSampleOrder(`ORD-${datePrefix}-0003`, daysAgo(1), customers[3], [
        { product: products[6], quantity: 2 },
        { product: products[8], quantity: 4 },
      ]),
    ];

    await Order.insertMany(sampleOrders);
    await Counter.insertMany([
      { _id: 'orderNumber', seq: sampleOrders.length },
      { _id: PRODUCT_COUNTER_ID, seq: products.length },
    ]);

    console.log(
      `Seed complete: ${products.length} products, ${customers.length} customers, ${sampleOrders.length} orders inserted.`
    );
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Database seeding failed:', error);
    process.exit(1);
  }
};

seedDatabase();
