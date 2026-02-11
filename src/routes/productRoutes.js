const express = require('express');
const router = express.Router();
const {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  adjustStock
} = require('../controllers/productController');
const { authenticate, authorize } = require('../middleware/auth');
const { productValidation } = require('../validators/validators');
const validate = require('../middleware/validate');

// Public routes
router.get('/', getAllProducts);
router.get('/:id', getProductById);

// Admin routes
router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  productValidation.create,
  validate,
  createProduct
);

router.put(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  productValidation.update,
  validate,
  updateProduct
);

router.patch(
  '/:id/stock',
  authenticate,
  authorize('ADMIN'),
  productValidation.stockAdjustment,
  validate,
  adjustStock
);

router.delete(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  deleteProduct
);

module.exports = router;
