const express = require('express');
const router = express.Router();
const {
  placeOrder,
  getOrders,
  cancelOrder
} = require('../controllers/orderController');
const { authenticate, authorize } = require('../middleware/auth');
const { orderValidation } = require('../validators/validators');
const validate = require('../middleware/validate');

router.use(authenticate);
router.use(authorize('customer', 'admin'));

router.post('/', orderValidation.placeOrder, validate, placeOrder);
router.get('/', getOrders);
router.patch('/:id/cancel', cancelOrder);

module.exports = router;