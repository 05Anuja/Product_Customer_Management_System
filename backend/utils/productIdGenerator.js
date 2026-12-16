const Counter = require("../models/Counter");
const Product = require("../models/Product");

const PRODUCT_COUNTER_ID = "productId";
const PRODUCT_ID_REGEX = /^PRD-(\d+)$/i;

const formatProductId = (seq) => `PRD-${String(seq).padStart(3, "0")}`;

/**
 * Finds the highest numeric suffix among existing PRD-XXXX productId values.
 */
const getMaxExistingProductSequence = async () => {
  const products = await Product.find(
    { productId: { $type: "string", $regex: /^PRD-\d+$/i } },
    { productId: 1 },
  ).lean();

  let maxSeq = 0;
  for (const product of products) {
    const match = PRODUCT_ID_REGEX.exec(product.productId);
    if (match) {
      const num = parseInt(match[1], 10);
      if (Number.isFinite(num) && num > maxSeq) {
        maxSeq = num;
      }
    }
  }
  return maxSeq;
};

/**
 * Initializes the productId counter from existing product records if absent.
 * Never resets or decrements an existing counter on application restarts.
 */
const initializeProductCounter = async () => {
  const existingCounter = await Counter.findById(PRODUCT_COUNTER_ID).lean();
  if (existingCounter) {
    return existingCounter.seq;
  }

  const maxSeq = await getMaxExistingProductSequence();

  try {
    await Counter.updateOne(
      { _id: PRODUCT_COUNTER_ID },
      { $setOnInsert: { seq: maxSeq } },
      { upsert: true },
    );
  } catch (error) {
    if (error?.code !== 11000) {
      throw error;
    }
  }

  const counter = await Counter.findById(PRODUCT_COUNTER_ID).lean();
  return counter?.seq ?? maxSeq;
};

/**
 * Atomically increments and returns the next sequential Product ID (e.g., PRD-0001).
 */
const generateNextProductId = async () => {
  await initializeProductCounter();

  const counter = await Counter.findOneAndUpdate(
    { _id: PRODUCT_COUNTER_ID },
    { $inc: { seq: 1 } },
    { upsert: true, new: true },
  );

  return formatProductId(counter.seq);
};

module.exports = {
  PRODUCT_COUNTER_ID,
  formatProductId,
  getMaxExistingProductSequence,
  initializeProductCounter,
  generateNextProductId,
};
