const pool = require('../config/database');

const placeOrder = async (req, res, next) => {
  const client = await pool.connect();

  try {
    const { shipping_address, payment_method } = req.body;
    const user_id = req.user.id;

    await client.query('BEGIN');

    const userCheck = await client.query(
      'SELECT is_active FROM users WHERE id = $1',
      [user_id]
    );

    if (userCheck.rows.length > 0 && !userCheck.rows[0].is_active) {
      await client.query('ROLLBACK');
      return res.status(403).json({
        success: false,
        message: 'Account flagged. Contact support.'
      });
    }

    const cartResult = await client.query(
      `SELECT ci.product_id, ci.quantity, p.name, p.price, p.stock
       FROM cart_items ci
       JOIN carts c ON ci.cart_id = c.id
       JOIN products p ON ci.product_id = p.id
       WHERE c.user_id = $1 AND c.status = 'ACTIVE'
       FOR UPDATE OF p`,
      [user_id]
    );

    if (cartResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: 'Cart is empty'
      });
    }

    const cartItems = cartResult.rows;

    for (const item of cartItems) {
      if (item.quantity > item.stock) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${item.name}`
        });
      }
    }

    const totalAmount = cartItems.reduce(
      (sum, item) => sum + (parseFloat(item.price) * item.quantity),
      0
    );

    const orderResult = await client.query(
      `INSERT INTO orders (user_id, total_amount, status, shipping_address, payment_method)
       VALUES ($1, $2, 'PLACED', $3, $4)
       RETURNING *`,
      [user_id, totalAmount, shipping_address, payment_method || 'cash_on_delivery'] // status is hardcoded in query
    );

    const order = orderResult.rows[0];

    for (const item of cartItems) {
      await client.query(
        `INSERT INTO order_items (order_id, product_id, quantity, price_at_purchase)
         VALUES ($1, $2, $3, $4)`,
        [order.id, item.product_id, item.quantity, item.price]
      );

      await client.query(
        `UPDATE products 
         SET stock = stock - $1
         WHERE id = $2`,
        [item.quantity, item.product_id]
      );
    }

    await client.query('DELETE FROM carts WHERE user_id = $1', [user_id]);

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      data: { order }
    });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

const getOrders = async (req, res, next) => {
  try {
    const { shipping_address, payment_method } = req.body;
    const user_id = req.user.id;

    const result = await pool.query(
      'SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC',
      [user_id]
    );

    res.status(200).json({
      success: true,
      data: { orders: result.rows }
    });
  } catch (error) {
    next(error);
  }
};

const cancelOrder = async (req, res, next) => {
  const client = await pool.connect();

  try {
    const { id } = req.params;
    const user_id = req.user.id;

    await client.query('BEGIN');

    const orderResult = await client.query(
      'SELECT * FROM orders WHERE id = $1 AND user_id = $2',
      [id, user_id]
    );

    if (orderResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    const order = orderResult.rows[0];

    if (order.status !== 'PLACED') {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: `Cannot cancel ${order.status} order`
      });
    }

    const itemsResult = await client.query(
      'SELECT product_id, quantity FROM order_items WHERE order_id = $1',
      [id]
    );

    for (const item of itemsResult.rows) {
      await client.query(
        'UPDATE products SET stock = stock + $1 WHERE id = $2',
        [item.quantity, item.product_id]
      );
    }

    await client.query(
      `UPDATE orders SET status = 'CANCELLED' WHERE id = $1`,
      [id]
    );

    await client.query(
      `UPDATE users
       SET cancelled_orders_count = cancelled_orders_count + 1,
           is_active = CASE WHEN cancelled_orders_count + 1 >= 5 THEN FALSE ELSE TRUE END
       WHERE id = $1`,
      [user_id]
    );

    await client.query('COMMIT');

    res.status(200).json({
      success: true,
      message: 'Order cancelled'
    });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

module.exports = { placeOrder, getOrders, cancelOrder };