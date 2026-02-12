# Mini E-Commerce API

A backend system simulating a basic online shopping platform. This project focuses on authentication, role-based access control, product management, cart operations, and order processing while ensuring proper business logic and data consistency.

##  Setup Instructions

### 1. Prerequisites
- Node.js (v14 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

### 2. Installation
1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

### 3. Environment Setup
1. Create a `.env` file in the root directory.
2. You can use the provided `.env.example` as a template:
   ```bash
   cp .env.example .env
   ```
3. Update the database credentials and JWT secret in `.env` to match your local setup.

### 4. Database Setup
Run the following commands to create the tables and seed initial data:
```bash
# Run migrations to create tables
npm run migrate

# Seed the database with sample data (Admin & Customer users, Products)
npm run seed
```

### 5. Running the API
Start the development server:
```bash
npm run dev
```
The server will start at `http://localhost:3000`.

---

## 🛠 Tech Stack
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: PostgreSQL (using `pg` driver)
- **Authentication**: JSON Web Token (JWT) + bcryptjs
- **Validation**: Custom middleware

---

## 🗄 Database Schema

The database consists of the following core entities:

### 1. Users (`users`)
- **id**: UUID, Primary Key
- **email**: Unique, Not Null
- **password_hash**: Hashed password
- **role**: Enum ('ADMIN', 'CUSTOMER')
- **is_active**: Boolean (for soft bans)
- **cancelled_orders_count**: Integer (for fraud tracking)

### 2. Products (`products`)
- **id**: UUID, Primary Key
- **name, description**: Text
- **price**: Numeric(10, 2)
- **stock**: Integer (cannot be negative)
- **is_active**: Boolean (for soft deletes)

### 3. Carts (`carts`)
- **id**: UUID, Primary Key
- **user_id**: FK to Users
- **status**: Enum ('ACTIVE', 'ORDERED')

### 4. Cart Items (`cart_items`)
- **cart_id, product_id**: FKs
- **quantity**: Integer

### 5. Orders (`orders`)
- **id**: UUID, Primary Key
- **user_id**: FK to Users
- **total_amount**: Numeric(10, 2)
- **status**: Enum ('PLACED', 'CANCELLED')
- **shipping_address**: Text
- **payment_method**: Text

### 6. Order Items (`order_items`)
- **order_id, product_id**: FKs
- **quantity**: Integer
- **price_at_purchase**: Numeric(10, 2) (snapshots price at time of order)

---

## Key Architectural Decisions
1.  **Layered Architecture**: The application is structured into Routes, Controllers, and Middleware for separation of concerns.
2.  **Transactional Integrity**: Critical operations like placing an order (which involves inventory deduction, order creation, and cart clearing) are wrapped in database transactions (`BEGIN`, `COMMIT`, `ROLLBACK`) to ensure data consistency.
3.  **Concurrency Control**: We use `FOR UPDATE` locking when checking stock levels during order placement to prevent race conditions where two users might buy the last item simultaneously.
4.  **Soft Deletes**: Products are not permanently deleted from the database. Instead, they are marked as inactive (`is_active = false`) to preserve historical order data.
5.  **Fraud Detection**: The system tracks the number of cancelled orders per user. If a user cancels too many orders (threshold: 5), their account is automatically flagged and deactivated.

---

## Assumptions
- **Stock Reservation**: Stock is deducted only when the order is successfully placed, not when added to the cart.
- **Single Active Cart**: A user can have only one `ACTIVE` cart at a time.
- **Currency**: All monetary values are treated as a standard unit (e.g., USD) with 2 decimal places.
- **Payment**: Payment processing is simulated; actual payment gateway integration is outside the scope.
- **Security**: The `JWT_SECRET` is generated using SHA-256 to ensure tokens are cryptographically strong and resistant to brute-force attacks.

---

## API Usage & Postman Import

### Base URL
`http://localhost:3000/api`

### <font color="skyblue">Importing Postman Collection</font>
1.  Open Postman.
2.  Click **Import**.
3.  Select the `postman.json` file included in this repository.
4.  The environments and variables are pre-configured.

### Admin Credentials
Use these credentials to test Admin features (like managing products):
- **Email**: `admin@ecommerce.com`
- **Password**: `Admin@123`

### Manual Request Examples
If you prefer not to use Postman, here are the request structures:

#### 1. Register Customer
**POST** `/auth/register`
```json
{
  "email": "newuser@example.com",
  "password": "password123"
}
```

#### 2. Login
**POST** `/auth/login`
```json
{
  "email": "admin@ecommerce.com",
  "password": "Admin@123"
}
```
*Response includes a JWT token. Add this to headers as `Authorization: Bearer <token>` for protected routes.*

#### 3. Place Order
**POST** `/orders`
```json
{
  "shipping_address": "123 Main St, City",
  "payment_method": "credit_card"
}
```

#### 4. Cancel Order
**PATCH** `/orders/{orderId}/cancel`
```json
{}
```
