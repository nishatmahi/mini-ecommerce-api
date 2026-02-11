const express = require('express');
const router = express.Router();
const {
  addToCart,
  getCart,
  removeFromCart
} = require('../controllers/cartController');
const { authenticate, authorize } = require('../middleware/auth');
const { cartValidation } = require('../validators/validators');
const validate = require('../middleware/validate');

router.use(authenticate);
router.use(authorize('customer', 'admin'));

router.post('/', cartValidation.addToCart, validate, addToCart);
router.get('/', getCart);
router.delete('/:id', removeFromCart);

module.exports = router;