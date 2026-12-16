const Product = require("../models/Product");
const Order = require("../models/Order");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { escapeRegex } = require("../utils/regex");
const { validateProductPayload } = require("../validators/productValidator");
const { generateNextProductId } = require("../utils/productIdGenerator");

// POST /api/products
const createProduct = asyncHandler(async (req, res) => {
  const payload = validateProductPayload(req.body);

  const existing = await Product.findOne({
    productCode: payload.productCode,
  }).collation({
    locale: "en",
    strength: 2,
  });

  if (existing) {
    throw new AppError(
      `Product code "${payload.productCode}" already exists`,
      409,
      [
        {
          field: "productCode",
          message: `Product code "${payload.productCode}" already exists`,
        },
      ],
    );
  }

  const productId = await generateNextProductId();
  const product = await Product.create({
    ...payload,
    productId,
  });

  res.status(201).json({
    success: true,
    message: "Product created successfully",
    data: product,
  });
});

// GET /api/products
const getProducts = asyncHandler(async (req, res) => {
  const {
    search = "",
    status = "",
    page = 1,
    limit = 10,
    all = "false",
  } = req.query;

  const filter = {};
  if (status && ["Active", "Inactive"].includes(status)) {
    filter.status = status;
  }

  if (search && String(search).trim()) {
    const regex = new RegExp(escapeRegex(String(search).trim()), "i");
    filter.$or = [
      { productId: regex },
      { productCode: regex },
      { productName: regex },
    ];
  }

  const fetchAll = String(all).toLowerCase() === "true";
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = fetchAll
    ? 1000
    : Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const skip = fetchAll ? 0 : (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find(filter).sort({ createdAt: 1 }).skip(skip).limit(limitNum),
    Product.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: products,
    pagination: {
      total,
      page: fetchAll ? 1 : pageNum,
      limit: fetchAll ? total || limitNum : limitNum,
      totalPages: fetchAll ? 1 : Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});

// GET /api/products/:id
const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new AppError("Product not found", 404);
  }

  res.status(200).json({
    success: true,
    data: product,
  });
});

// PUT /api/products/:id
const updateProduct = asyncHandler(async (req, res) => {
  const existingProduct = await Product.findById(req.params.id);
  if (!existingProduct) {
    throw new AppError("Product not found", 404);
  }

  const payload = validateProductPayload(req.body);

  const duplicate = await Product.findOne({
    _id: { $ne: req.params.id },
    productCode: payload.productCode,
  }).collation({ locale: "en", strength: 2 });

  if (duplicate) {
    throw new AppError(
      `Product code "${payload.productCode}" already exists`,
      409,
      [
        {
          field: "productCode",
          message: `Product code "${payload.productCode}" already exists`,
        },
      ],
    );
  }

  existingProduct.productCode = payload.productCode;
  existingProduct.productName = payload.productName;
  existingProduct.unitPrice = payload.unitPrice;
  existingProduct.availableStock = payload.availableStock;
  existingProduct.status = payload.status;

  const updatedProduct = await existingProduct.save();

  res.status(200).json({
    success: true,
    message: "Product updated successfully",
    data: updatedProduct,
  });
});

// DELETE /api/products/:id
const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new AppError("Product not found", 404);
  }

  const isReferenced = await Order.exists({ "items.product": req.params.id });
  if (isReferenced) {
    throw new AppError(
      "Cannot delete product because it is referenced in existing orders. You can mark it as Inactive instead.",
      409,
    );
  }

  await product.deleteOne();

  res.status(200).json({
    success: true,
    message: "Product deleted successfully",
    data: { _id: req.params.id },
  });
});

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
};
