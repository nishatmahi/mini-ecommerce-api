const pool = require('../config/database');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

const seedDatabase = async () => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Create or get Admin
    console.log('Creating/Getting admin user...');
    const hashedPassword = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Admin@123', 10);
    let adminId = uuidv4();
    const now = new Date();

    // Try to find existing admin
    const existingAdmin = await client.query('SELECT id FROM users WHERE email = $1', [process.env.ADMIN_EMAIL || 'admin@ecommerce.com']);
    if (existingAdmin.rows.length > 0) {
      adminId = existingAdmin.rows[0].id;
    } else {
      await client.query(`
          INSERT INTO users (id, email, password_hash, role, is_active, cancelled_orders_count, created_at, updated_at)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        `, [adminId, process.env.ADMIN_EMAIL || 'admin@ecommerce.com', hashedPassword, 'ADMIN', true, 0, now, now]);
    }

    // Create or get Customer
    console.log('Creating/Getting sample customer...');
    const customerPassword = await bcrypt.hash('Customer@123', 10);
    let customerId = uuidv4();

    const existingCustomer = await client.query('SELECT id FROM users WHERE email = $1', ['john@example.com']);
    if (existingCustomer.rows.length > 0) {
      customerId = existingCustomer.rows[0].id;
    } else {
      await client.query(`
          INSERT INTO users (id, email, password_hash, role, is_active, cancelled_orders_count, created_at, updated_at)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        `, [customerId, 'john@example.com', customerPassword, 'CUSTOMER', true, 0, now, now]);
    }

    // Create carts for users
    console.log('Creating carts for users...');
    await client.query(`
      INSERT INTO carts (id, user_id, status, created_at)
      VALUES ($1, $2, $3, $4)
    `, [uuidv4(), adminId, 'ACTIVE', now]);

    await client.query(`
      INSERT INTO carts (id, user_id, status, created_at)
      VALUES ($1, $2, $3, $4)
    `, [uuidv4(), customerId, 'ACTIVE', now]);

    console.log('Creating sample products...');
    const products = [
      ['Laptop', 'High-performance laptop with 16GB RAM', 999.99, 50],
      ['Smartphone', 'Latest smartphone with 5G', 699.99, 100],
      ['Headphones', 'Noise-cancelling wireless headphones', 199.99, 75],
      ['Coffee Maker', 'Programmable coffee maker', 89.99, 30],
      ['Running Shoes', 'Comfortable running shoes', 79.99, 60]
    ];

    for (const product of products) {
      await client.query(`
        INSERT INTO products (id, name, description, price, stock, is_active, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `, [uuidv4(), product[0], product[1], product[2], product[3], true, now, now]);
    }

    await client.query('COMMIT');
    console.log('Database seeded successfully!');
    console.log('\n📝 Login Credentials:');
    console.log('Admin: admin@ecommerce.com / Admin@123');
    console.log('Customer: john@example.com / Customer@123');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error seeding database:', error);
    throw error;
  } finally {
    client.release();
  }
};

const runSeed = async () => {
  try {
    await seedDatabase();
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
};

runSeed();
