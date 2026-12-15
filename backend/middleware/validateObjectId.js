const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

/**
 * Validates that req.params[paramName] is a valid MongoDB ObjectId.
 */
const validateObjectId = (paramName = 'id') => (req, res, next) => {
  const id = req.params[paramName];
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError(`Invalid ${paramName} format`, 400));
  }
  return next();
};

module.exports = validateObjectId;
