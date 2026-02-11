const { body, param } = require('express-validator');

const authValidation = {
  register: [
    body('email').trim().isEmail().withMessage('Valid email required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be 6+ characters')
  ],
  login: [
    body('email').trim().isEmail().withMessage('Valid email required'),
    body('password').notEmpty().withMessage('Password required')
  ]
};

const productValidation = {
  create: [
    body('name').trim().notEmpty().withMessage('Product name required'),
    body('description').optional().trim(),
    body('price').isFloat({ min: 0 }).withMessage('Price must be non-negative'),
    body('stock').isInt({ min: 0 }).withMessage('Stock must be non-negative')
  ],
  update: [
    param('id').isUUID().withMessage('Invalid product ID'),
    body('name').optional().trim().notEmpty().withMessage('Product name cannot be empty'),
    body('description').optional().trim(),
    body('price').optional().isFloat({ min: 0 }).withMessage('Price must be non-negative'),
    body('stock').optional().isInt({ min: 0 }).withMessage('Stock must be non-negative')
  ],
  stockAdjustment: [
    param('id').isUUID().withMessage('Invalid product ID'),
    body('adjustment').isInt().withMessage('Adjustment must be an integer')
  ]
};

const cartValidation = {
  addToCart: [
    body('product_id').isUUID().withMessage('Invalid product ID'),
    body('quantity')
      .isInt().withMessage('Quantity must be an integer')
      .custom((value) => {
        if (value === 0) {
          throw new Error('Quantity cannot be 0');
        }
        if (value === undefined || value === null) {
          throw new Error('Quantity is required');
        }
        return true;
      })
  ],
  updateQuantity: [
    body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1')
  ]
};

const orderValidation = {
  placeOrder: [],
  cancelOrder: [
    param('orderId').isUUID().withMessage('Invalid order ID')
  ]
};

module.exports = {
  authValidation,
  productValidation,
  cartValidation,
  orderValidation
};
