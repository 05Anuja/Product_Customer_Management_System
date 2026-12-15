const express = require('express');
const validateObjectId = require('../middleware/validateObjectId');
const { createOrder, getOrders, getOrderById } = require('../controllers/orderController');

const router = express.Router();

router.route('/').get(getOrders).post(createOrder);

router.route('/:id').get(validateObjectId('id'), getOrderById);

module.exports = router;
