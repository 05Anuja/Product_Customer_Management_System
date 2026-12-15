const express = require('express');
const validateObjectId = require('../middleware/validateObjectId');
const {
  createCustomer,
  getCustomers,
  getCustomerById,
  updateCustomer,
  deleteCustomer,
} = require('../controllers/customerController');

const router = express.Router();

router.route('/').get(getCustomers).post(createCustomer);

router
  .route('/:id')
  .all(validateObjectId('id'))
  .get(getCustomerById)
  .put(updateCustomer)
  .delete(deleteCustomer);

module.exports = router;
