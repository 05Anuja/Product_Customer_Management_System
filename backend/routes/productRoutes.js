const express = require('express');
const validateObjectId = require('../middleware/validateObjectId');
const {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');

const router = express.Router();

router.route('/').get(getProducts).post(createProduct);

router
  .route('/:id')
  .all(validateObjectId('id'))
  .get(getProductById)
  .put(updateProduct)
  .delete(deleteProduct);

module.exports = router;
