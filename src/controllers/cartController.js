const pool = require('../config/database');

const addToCart = async (req, res, next) => {
  const client = await pool.connect();

  try {
    const { product_id, quantity } = req.body;
    const user_id = req.user.id;

    await client.query('BEGIN');

    const productResult = await client.query(
      'SELECT id, name, price, stock FROM products WHERE id = $1',
      [product_id]
    );

    if (productResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    const product = productResult.rows[0];

    // Get or create active cart for user
    let cartResult = await client.query(
      "SELECT id FROM carts WHERE user_id = $1 AND status = 'ACTIVE' LIMIT 1",
      [user_id]
    );

    let cart_id;
    if (cartResult.rows.length === 0) {
      const newCart = await client.query(
        'INSERT INTO carts (user_id, status) VALUES ($1, $2) RETURNING id',
        [user_id, 'ACTIVE']
      );
      cart_id = newCart.rows[0].id;
    } else {
      cart_id = cartResult.rows[0].id;
    }

    // Check if item already exists in cart
    const existingCartItem = await client.query(
      'SELECT id, quantity FROM cart_items WHERE cart_id = $1 AND product_id = $2',
      [cart_id, product_id]
    );

    const totalQuantity = existingCartItem.rows.length > 0
      ? existingCartItem.rows[0].quantity + quantity
      : quantity;

    if (totalQuantity <= 0 && existingCartItem.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: 'Cannot add negative quantity to new item'
      });
    }

    if (totalQuantity > product.stock) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: `Only ${product.stock} items available`
      });
    }

    let cartItem;

    if (totalQuantity <= 0) {
      // Remove item if quantity becomes 0 or less
      await client.query(
        'DELETE FROM cart_items WHERE id = $1',
        [existingCartItem.rows[0].id]
      );
      cartItem = null; // Item removed
    } else if (existingCartItem.rows.length > 0) {
      const updateResult = await client.query(
        `UPDATE cart_items 
         SET quantity = $1
         WHERE cart_id = $2 AND product_id = $3
         RETURNING *`,
        [totalQuantity, cart_id, product_id]
      );
      cartItem = updateResult.rows[0];
    } else {
      const insertResult = await client.query(
        `INSERT INTO cart_items (cart_id, product_id, quantity)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [cart_id, product_id, quantity]
      );
      cartItem = insertResult.rows[0];
    }

    await client.query('COMMIT');

    res.status(200).json({
      success: true,
      message: 'Product added to cart',
      data: { cart_item: cartItem }
    });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

const getCart = async (req, res, next) => {
  try {
    const user_id = req.user.id;

    // Get active cart
    const cartResult = await pool.query(
      "SELECT id FROM carts WHERE user_id = $1 AND status = 'ACTIVE' LIMIT 1",
      [user_id]
    );

    if (cartResult.rows.length === 0) {
      return res.status(200).json({
        success: true,
        data: {
          cart_items: [],
          total_amount: '0.00'
        }
      });
    }

    const cart_id = cartResult.rows[0].id;

    const result = await pool.query(
      `SELECT 
        ci.id as cart_item_id,
        ci.quantity,
        p.id as product_id,
        p.name,
        p.price,
        p.stock,
        (ci.quantity * p.price) as subtotal
       FROM cart_items ci
       JOIN products p ON ci.product_id = p.id
       WHERE ci.cart_id = $1`,
      [cart_id]
    );

    const total = result.rows.reduce((sum, item) => sum + parseFloat(item.subtotal), 0);

    res.status(200).json({
      success: true,
      data: {
        cart_items: result.rows,
        total_amount: total.toFixed(2)
      }
    });
  } catch (error) {
    next(error);
  }
};

const removeFromCart = async (req, res, next) => {
  const client = await pool.connect();

  try {
    const { id } = req.params;
    const user_id = req.user.id;

    // Get user's active cart
    const cartResult = await client.query(
      "SELECT id FROM carts WHERE user_id = $1 AND status = 'ACTIVE' LIMIT 1",
      [user_id]
    );

    if (cartResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Cart not found'
      });
    }

    const cart_id = cartResult.rows[0].id;

    const result = await client.query(
      'DELETE FROM cart_items WHERE id = $1 AND cart_id = $2 RETURNING id',
      [id, cart_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Cart item not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Item removed from cart'
    });
  } catch (error) {
    next(error);
  } finally {
    client.release();
  }
};

module.exports = { addToCart, getCart, removeFromCart };