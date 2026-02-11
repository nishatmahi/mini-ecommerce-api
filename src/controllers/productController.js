const { v4: uuidv4 } = require('uuid');
const pool = require('../config/database');

// ============================================
// Database Functions for Products
// ============================================

const db = {
  // Create a new product
  async createProduct({ name, description, price, stock }) {
    const id = uuidv4();
    const now = new Date();
    
    const result = await pool.query(
      `INSERT INTO products (id, name, description, price, stock, is_active, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [id, name, description, price, stock, true, now, now]
    );
    return result.rows[0];
  },

  // Get all active products
  async getAllProducts() {
    const result = await pool.query(
      'SELECT * FROM products WHERE is_active = true ORDER BY created_at DESC'
    );
    return result.rows;
  },

  // Get product by ID
  async getProductById(id) {
    const result = await pool.query(
      'SELECT * FROM products WHERE id = $1',
      [id]
    );
    return result.rows[0];
  },

  // Update product (partial update)
  async updateProduct(id, { name, description, price, stock }) {
    const result = await pool.query(
      `UPDATE products 
       SET name = COALESCE($1, name),
           description = COALESCE($2, description),
           price = COALESCE($3, price),
           stock = COALESCE($4, stock),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $5 AND is_active = true
       RETURNING *`,
      [name, description, price, stock, id]
    );
    return result.rows[0];
  },

  // Soft delete product
  async deleteProduct(id) {
    const result = await pool.query(
      `UPDATE products SET is_active = false, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $1 AND is_active = true RETURNING id`,
      [id]
    );
    return result.rows[0];
  },

  // Adjust stock (add or subtract)
  async adjustStock(id, adjustment) {
    const result = await pool.query(
      `UPDATE products 
       SET stock = stock + $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND is_active = true AND stock + $1 >= 0
       RETURNING *`,
      [adjustment, id]
    );
    return result.rows[0];
  }
};

// ============================================
// Controller Functions
// ============================================

const createProduct = async (req, res, next) => {
  try {
    const { name, description, price, stock } = req.body;

    const product = await db.createProduct({ name, description, price, stock });

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: { product }
    });
  } catch (error) {
    next(error);
  }
};

const getAllProducts = async (req, res, next) => {
  try {
    const products = await db.getAllProducts();

    res.status(200).json({
      success: true,
      data: { 
        products,
        count: products.length
      }
    });
  } catch (error) {
    next(error);
  }
};

const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await db.getProductById(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    res.status(200).json({
      success: true,
      data: { product }
    });
  } catch (error) {
    next(error);
  }
};

const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, price, stock } = req.body;

    const product = await db.updateProduct(id, { name, description, price, stock });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or nothing to update'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      data: { product }
    });
  } catch (error) {
    next(error);
  }
};

const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await db.deleteProduct(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

const adjustStock = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { adjustment } = req.body;

    const product = await db.adjustStock(id, adjustment);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or stock cannot be negative'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Stock adjusted successfully',
      data: { product }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  adjustStock,
  db // Export for testing/reuse
};
