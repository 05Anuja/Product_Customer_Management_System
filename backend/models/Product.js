const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    productId: {
      type: String,
      trim: true,
      immutable: true,
    },
    productCode: {
      type: String,
      required: [true, 'Product code is required'],
      trim: true,
      maxlength: [50, 'Product code cannot exceed 50 characters'],
    },
    productName: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [150, 'Product name cannot exceed 150 characters'],
    },
    unitPrice: {
      type: Number,
      required: [true, 'Unit price is required'],
      validate: {
        validator: (value) => typeof value === 'number' && Number.isFinite(value) && value > 0,
        message: 'Unit price must be greater than zero',
      },
    },
    availableStock: {
      type: Number,
      required: [true, 'Available stock is required'],
      validate: {
        validator: (value) => Number.isInteger(value) && value >= 0,
        message: 'Available stock must be a non-negative whole number',
      },
    },
    status: {
      type: String,
      enum: {
        values: ['Active', 'Inactive'],
        message: 'Status must be either Active or Inactive',
      },
      default: 'Active',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Unique index on generated productId while safely allowing legacy records without one
productSchema.index(
  { productId: 1 },
  { unique: true, partialFilterExpression: { productId: { $type: 'string' } } }
);

// Case-insensitive unique index ensures "prd-01" and "PRD-01" cannot both exist
productSchema.index({ productCode: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

module.exports = mongoose.model('Product', productSchema);
