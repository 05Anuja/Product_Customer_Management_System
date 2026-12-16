const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryReplSet } = require('mongodb-memory-server');

const app = require('../app');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const Order = require('../models/Order');
const Counter = require('../models/Counter');
const { initializeProductCounter } = require('../utils/productIdGenerator');

let replSet;

before(async () => {
  process.env.NODE_ENV = 'test';
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  const uri = replSet.getUri();
  await mongoose.connect(uri);
  await Product.syncIndexes();
  await Order.syncIndexes();
});

after(async () => {
  await mongoose.disconnect();
  if (replSet) {
    await replSet.stop();
  }
});

beforeEach(async () => {
  await Promise.all([
    Order.deleteMany({}),
    Product.deleteMany({}),
    Customer.deleteMany({}),
    Counter.deleteMany({}),
  ]);
});

describe('Product Master API', () => {
  it('creates, lists, updates, and deletes a product with validations', async () => {
    // Reject invalid price
    const badPrice = await request(app).post('/api/products').send({
      productCode: 'PRD-01',
      productName: 'Mouse',
      unitPrice: 0,
      availableStock: 10,
      status: 'Active',
    });
    assert.equal(badPrice.status, 400);

    // Reject negative stock
    const badStock = await request(app).post('/api/products').send({
      productCode: 'PRD-01',
      productName: 'Mouse',
      unitPrice: 25.5,
      availableStock: -1,
      status: 'Active',
    });
    assert.equal(badStock.status, 400);

    // Create valid product
    const created = await request(app).post('/api/products').send({
      productCode: 'PRD-01',
      productName: 'Wireless Mouse',
      unitPrice: 25.5,
      availableStock: 15,
      status: 'Active',
    });
    assert.equal(created.status, 201);
    assert.equal(created.body.data.productId, 'PRD-0001');
    assert.equal(created.body.data.productCode, 'PRD-01');
    const productId = created.body.data._id;

    // Enforce unique productCode (case-insensitive)
    const duplicate = await request(app).post('/api/products').send({
      productCode: 'prd-01',
      productName: 'Duplicate Mouse',
      unitPrice: 10,
      availableStock: 5,
      status: 'Active',
    });
    assert.equal(duplicate.status, 409);

    // Search & filter
    const listRes = await request(app).get('/api/products?search=Mouse&status=Active');
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.length, 1);

    // Update (ensure tampered productId cannot overwrite generated productId)
    const updated = await request(app).put(`/api/products/${productId}`).send({
      productId: 'PRD-9999',
      productCode: 'PRD-01',
      productName: 'Pro Wireless Mouse',
      unitPrice: 29.99,
      availableStock: 20,
      status: 'Active',
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.productId, 'PRD-0001');
    assert.equal(updated.body.data.productName, 'Pro Wireless Mouse');

    // Delete unreferenced product
    const deleted = await request(app).delete(`/api/products/${productId}`);
    assert.equal(deleted.status, 200);
  });

  it('generates sequential productIds, never reuses deleted IDs, and handles concurrency', async () => {
    // 1. Sequential creation ignores any client-supplied productId
    const p1 = await request(app).post('/api/products').send({
      productId: 'CUSTOM-999',
      productCode: 'SKU-A',
      productName: 'Item A',
      unitPrice: 10,
      availableStock: 5,
      status: 'Active',
    });
    const p2 = await request(app).post('/api/products').send({
      productCode: 'SKU-B',
      productName: 'Item B',
      unitPrice: 20,
      availableStock: 5,
      status: 'Active',
    });
    assert.equal(p1.status, 201);
    assert.equal(p2.status, 201);
    assert.equal(p1.body.data.productId, 'PRD-0001');
    assert.equal(p2.body.data.productId, 'PRD-0002');

    // 2. Search by generated productId
    const searchRes = await request(app).get('/api/products?search=PRD-0002');
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.data.length, 1);
    assert.equal(searchRes.body.data[0].productCode, 'SKU-B');

    // 3. Delete PRD-0002 and ensure next product gets PRD-0003 (not reused)
    const delRes = await request(app).delete(`/api/products/${p2.body.data._id}`);
    assert.equal(delRes.status, 200);

    const p3 = await request(app).post('/api/products').send({
      productCode: 'SKU-C',
      productName: 'Item C',
      unitPrice: 30,
      availableStock: 5,
      status: 'Active',
    });
    assert.equal(p3.status, 201);
    assert.equal(p3.body.data.productId, 'PRD-0003');

    // 4. Simultaneous product creation generates distinct sequential IDs
    const concurrentReqs = [1, 2, 3, 4, 5].map((n) =>
      request(app).post('/api/products').send({
        productCode: `CONC-${n}`,
        productName: `Concurrent Product ${n}`,
        unitPrice: 15 + n,
        availableStock: 10,
        status: 'Active',
      })
    );
    const concurrentRes = await Promise.all(concurrentReqs);
    for (const res of concurrentRes) {
      assert.equal(res.status, 201);
    }
    const generatedIds = concurrentRes.map((r) => r.body.data.productId).sort();
    assert.deepEqual(generatedIds, ['PRD-0004', 'PRD-0005', 'PRD-0006', 'PRD-0007', 'PRD-0008']);
  });

  it('handles legacy products without productId and initializes counter without resetting on restart', async () => {
    // Multiple legacy products without productId coexist safely with the unique index
    const legacy1 = await Product.create({
      productCode: 'LEG-01',
      productName: 'Legacy Item 1',
      unitPrice: 12,
      availableStock: 3,
      status: 'Active',
    });
    const legacy2 = await Product.create({
      productCode: 'LEG-02',
      productName: 'Legacy Item 2',
      unitPrice: 14,
      availableStock: 4,
      status: 'Active',
    });

    // Legacy product can still be updated safely
    const legacyUpdate = await request(app).put(`/api/products/${legacy1._id}`).send({
      productCode: 'LEG-01',
      productName: 'Legacy Item 1 Updated',
      unitPrice: 13,
      availableStock: 6,
      status: 'Active',
    });
    assert.equal(legacyUpdate.status, 200);
    assert.equal(legacyUpdate.body.data.productName, 'Legacy Item 1 Updated');
    assert.equal(legacy2.productId, undefined);

    // Existing product with PRD-0005 and missing Counter initializes counter to 5
    const seededHigh = await Product.create({
      productId: 'PRD-0005',
      productCode: 'HIGH-05',
      productName: 'Existing Numbered Product',
      unitPrice: 50,
      availableStock: 10,
      status: 'Active',
    });
    assert.equal(seededHigh.productId, 'PRD-0005');

    await initializeProductCounter();
    const nextCreated = await request(app).post('/api/products').send({
      productCode: 'NEW-06',
      productName: 'New Product After Legacy',
      unitPrice: 25,
      availableStock: 10,
      status: 'Active',
    });
    assert.equal(nextCreated.status, 201);
    assert.equal(nextCreated.body.data.productId, 'PRD-0006');

    // Delete PRD-0006 and simulate app restart: counter must NOT reset back to 5
    await request(app).delete(`/api/products/${nextCreated.body.data._id}`);
    const seqAfterRestart = await initializeProductCounter();
    assert.equal(seqAfterRestart, 6);

    const afterRestartCreated = await request(app).post('/api/products').send({
      productCode: 'NEW-07',
      productName: 'Product After Restart',
      unitPrice: 35,
      availableStock: 10,
      status: 'Active',
    });
    assert.equal(afterRestartCreated.status, 201);
    assert.equal(afterRestartCreated.body.data.productId, 'PRD-0007');
  });
});

describe('Customer Master API', () => {
  it('validates email and mobile number and supports CRUD', async () => {
    const badEmail = await request(app).post('/api/customers').send({
      customerName: 'Alice',
      email: 'not-an-email',
      mobileNumber: '9876543210',
      address: '123 Main St',
      status: 'Active',
    });
    assert.equal(badEmail.status, 400);

    const badMobile = await request(app).post('/api/customers').send({
      customerName: 'Alice',
      email: 'alice@example.com',
      mobileNumber: '123',
      address: '123 Main St',
      status: 'Active',
    });
    assert.equal(badMobile.status, 400);

    const created = await request(app).post('/api/customers').send({
      customerName: 'Alice Smith',
      email: 'alice@example.com',
      mobileNumber: '+1 415 555 0199',
      address: '123 Market St, San Francisco',
      status: 'Active',
    });
    assert.equal(created.status, 201);
    const customerId = created.body.data._id;

    const listRes = await request(app).get('/api/customers?search=alice@example.com');
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.length, 1);

    const updated = await request(app).put(`/api/customers/${customerId}`).send({
      customerName: 'Alice Johnson',
      email: 'alice@example.com',
      mobileNumber: '+1 415 555 0199',
      address: '456 Market St, San Francisco',
      status: 'Active',
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.customerName, 'Alice Johnson');

    const deleted = await request(app).delete(`/api/customers/${customerId}`);
    assert.equal(deleted.status, 200);
  });
});

describe('Order Management, Stock Deduction, Snapshots & Dashboard API', () => {
  it('enforces order rules, recalculates totals, deducts stock atomically, and preserves snapshots', async () => {
    const activeCustomer = await Customer.create({
      customerName: 'John Buyer',
      email: 'john@example.com',
      mobileNumber: '9876543210',
      address: '100 Main Road',
      status: 'Active',
    });
    const inactiveCustomer = await Customer.create({
      customerName: 'Inactive Buyer',
      email: 'inactive@example.com',
      mobileNumber: '9876543211',
      address: '200 Side Road',
      status: 'Inactive',
    });

    const p1 = await Product.create({
      productCode: 'P-100',
      productName: 'Mechanical Keyboard',
      unitPrice: 19.99,
      availableStock: 10,
      status: 'Active',
    });
    const p2 = await Product.create({
      productCode: 'P-200',
      productName: 'USB-C Hub',
      unitPrice: 49.5,
      availableStock: 4,
      status: 'Active',
    });
    const inactiveProduct = await Product.create({
      productCode: 'P-300',
      productName: 'Legacy Cable',
      unitPrice: 9.99,
      availableStock: 20,
      status: 'Inactive',
    });

    // 1. Reject inactive customer
    const resInactiveCust = await request(app).post('/api/orders').send({
      customer: inactiveCustomer._id,
      items: [{ product: p1._id, quantity: 1 }],
    });
    assert.equal(resInactiveCust.status, 400);

    // 2. Reject inactive product
    const resInactiveProd = await request(app).post('/api/orders').send({
      customer: activeCustomer._id,
      items: [{ product: inactiveProduct._id, quantity: 1 }],
    });
    assert.equal(resInactiveProd.status, 400);

    // 3. Reject duplicate product in same order
    const resDupProd = await request(app).post('/api/orders').send({
      customer: activeCustomer._id,
      items: [
        { product: p1._id, quantity: 1 },
        { product: p1._id, quantity: 2 },
      ],
    });
    assert.equal(resDupProd.status, 400);

    // 4. Reject order when item #2 exceeds stock, and verify item #1 stock is NOT deducted
    const resInsufficient = await request(app).post('/api/orders').send({
      customer: activeCustomer._id,
      items: [
        { product: p1._id, quantity: 3 },
        { product: p2._id, quantity: 99 },
      ],
    });
    assert.equal(resInsufficient.status, 400);
    const p1AfterFail = await Product.findById(p1._id);
    assert.equal(p1AfterFail.availableStock, 10);

    // 5. Create valid order (with tampered client totals that backend must ignore)
    const resOrder = await request(app).post('/api/orders').send({
      customer: activeCustomer._id,
      grandTotal: 1.0,
      items: [
        { product: p1._id, quantity: 3, unitPrice: 0.01, lineTotal: 0.03 },
        { product: p2._id, quantity: 2, unitPrice: 0.01, lineTotal: 0.02 },
      ],
    });
    assert.equal(resOrder.status, 201);
    const order = resOrder.body.data;
    assert.match(order.orderNumber, /^ORD-\d{8}-\d{4}$/);
    // 3 * 19.99 = 59.97; 2 * 49.50 = 99.00; grandTotal = 158.97
    assert.equal(order.items[0].lineTotal, 59.97);
    assert.equal(order.items[1].lineTotal, 99);
    assert.equal(order.grandTotal, 158.97);

    // Verify stock deducted
    const p1Updated = await Product.findById(p1._id);
    const p2Updated = await Product.findById(p2._id);
    assert.equal(p1Updated.availableStock, 7);
    assert.equal(p2Updated.availableStock, 2);

    // 6. Safe deletion blocks deleting referenced product and customer
    const delRefProd = await request(app).delete(`/api/products/${p1._id}`);
    assert.equal(delRefProd.status, 409);

    const delRefCust = await request(app).delete(`/api/customers/${activeCustomer._id}`);
    assert.equal(delRefCust.status, 409);

    // 7. Historical snapshot preserved after product edit
    await request(app).put(`/api/products/${p1._id}`).send({
      productCode: 'P-100',
      productName: 'Renamed Keyboard V2',
      unitPrice: 99.99,
      availableStock: 7,
      status: 'Active',
    });
    const fetchedOrder = await request(app).get(`/api/orders/${order._id}`);
    assert.equal(fetchedOrder.status, 200);
    assert.equal(fetchedOrder.body.data.items[0].productName, 'Mechanical Keyboard');
    assert.equal(fetchedOrder.body.data.items[0].unitPrice, 19.99);

    // 8. Dashboard stats check
    const statsRes = await request(app).get('/api/dashboard/stats');
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.body.data.totalProducts, 3);
    assert.equal(statsRes.body.data.activeProducts, 2);
    assert.equal(statsRes.body.data.totalCustomers, 2);
    assert.equal(statsRes.body.data.activeCustomers, 1);
    assert.equal(statsRes.body.data.totalOrders, 1);
    assert.equal(statsRes.body.data.totalRevenue, 158.97);
    assert.equal(statsRes.body.data.recentOrders.length, 1);
    assert.ok(statsRes.body.data.lowStockProducts.length >= 2);
  });

  it('prevents negative stock under concurrent order requests', async () => {
    const customer = await Customer.create({
      customerName: 'Concurrent Buyer',
      email: 'concurrent@example.com',
      mobileNumber: '9876543219',
      address: '500 Race Ave',
      status: 'Active',
    });

    const scarceProduct = await Product.create({
      productCode: 'SCARCE-01',
      productName: 'Limited GPU',
      unitPrice: 499.99,
      availableStock: 3,
      status: 'Active',
    });

    const [resA, resB] = await Promise.all([
      request(app).post('/api/orders').send({
        customer: customer._id,
        items: [{ product: scarceProduct._id, quantity: 2 }],
      }),
      request(app).post('/api/orders').send({
        customer: customer._id,
        items: [{ product: scarceProduct._id, quantity: 2 }],
      }),
    ]);

    const statuses = [resA.status, resB.status].sort((a, b) => a - b);
    assert.equal(statuses[0], 201);
    assert.ok([400, 409].includes(statuses[1]));

    const finalProduct = await Product.findById(scarceProduct._id);
    assert.equal(finalProduct.availableStock, 1);
  });
});
