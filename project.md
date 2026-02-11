# 🛒 Mini E-Commerce API – **Complete Project Specification (Single Source of Truth)**

⚠️ **IMPORTANT**
This file was generated with the help of fucking dumbass chatgpt from **project_details.md** file. 
Therefore, you must make sure to look into both project_details.md file and this file to decide a functionality of an endpoint.
---

## 1. Project Overview

The **Mini E-Commerce API** is a backend system that simulates a basic online shopping platform.

The project focuses on:
- Secure authentication
- Role-based access control
- Product and inventory management
- Cart lifecycle management
- Order processing
- Fraud prevention
- Strict business rules
- Data consistency using PostgreSQL transactions

This project **does NOT include frontend concerns**.  
It is a **pure backend API**.

---

## 2. High-Level Goals

- Prevent ordering more items than available stock
- Prevent stock abuse via repeated order cancellations
- Ensure order totals are immutable
- Maintain transactional integrity
- Allow AI agents to implement features independently, endpoint by endpoint

---

## 3. Tech Stack (Fixed)

| Component | Choice |
|---|---|
| Language | Any (Node.js / Python / Java etc.) |
| API Style | REST |
| Database | PostgreSQL |
| Auth | JWT |
| Passwords | Strong hashing (bcrypt / argon2) |
| ORM | Optional |
| Migrations | Required |
| Soft Deletes | Required |

---

## 4. Roles & Permissions

### Roles
- `ADMIN`
- `CUSTOMER`

### Role Rules
| Feature | Admin | Customer |
|---|---|---|
| Register | ❌ | ✅ |
| Login | ✅ | ✅ |
| Manage products | ✅ | ❌ |
| Manage stock | ✅ | ❌ |
| Cart operations | ❌ | ✅ |
| Place orders | ❌ | ✅ |
| Cancel orders | ❌ | ✅ |

---

## 5. Authentication & Authorization

### Authentication
- JWT-based authentication
- Access token required for all protected endpoints
- JWT payload must include:
  - `user_id`
  - `role`

### Authorization
- Role-based middleware
- Requests must be rejected if:
  - Token is missing
  - Token is invalid
  - Role does not match endpoint

---

## 6. Database Design (PostgreSQL)

### 6.1 users

```sql
CREATE TABLE users (
    id UUID PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT CHECK (role IN ('ADMIN', 'CUSTOMER')) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    cancelled_orders_count INT DEFAULT 0,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL
);

CREATE TABLE carts (
    id UUID PRIMARY KEY,
    user_id UUID REFERENCES users(id),
    status TEXT CHECK (status IN ('ACTIVE', 'ORDERED')),
    created_at TIMESTAMP NOT NULL
);

CREATE TABLE cart_items (
    id UUID PRIMARY KEY,
    cart_id UUID REFERENCES carts(id),
    product_id UUID REFERENCES products(id),
    quantity INT NOT NULL CHECK (quantity > 0),
    UNIQUE (cart_id, product_id)
);
CREATE TABLE orders (
    id UUID PRIMARY KEY,
    user_id UUID REFERENCES users(id),
    total_amount NUMERIC(10,2) NOT NULL,
    status TEXT CHECK (status IN ('PLACED', 'CANCELLED')),
    created_at TIMESTAMP NOT NULL
);
CREATE TABLE order_items (
    id UUID PRIMARY KEY,
    order_id UUID REFERENCES orders(id),
    product_id UUID REFERENCES products(id),
    quantity INT NOT NULL,
    price_at_purchase NUMERIC(10,2) NOT NULL
);
```

## 7. Authentication Endpoints
### 7.1 POST /auth/register

Registers a new CUSTOMER only.

Request Body

{
  "email": "string",
  "password": "string"
}

Rules

Email must be unique

Password must be hashed

Role is always CUSTOMER

Create an ACTIVE cart for the user

7.2 POST /auth/login

Request Body

{
  "email": "string",
  "password": "string"
}

Logic

Verify password

Reject inactive users

Return JWT

8. Product Management (ADMIN ONLY)
8.1 POST /admin/products

Body

{
  "name": "string",
  "description": "string",
  "price": 100.50,
  "stock": 10
}

Rules

Price ≥ 0

Stock ≥ 0

8.2 PUT /admin/products/{productId}

Body

{
  "name": "string",
  "description": "string",
  "price": 50.00,
  "stock": 5
}

Rules

Partial updates allowed

Stock cannot become negative

8.3 DELETE /admin/products/{productId}

Behavior

Soft delete

Product becomes unavailable

8.4 PATCH /admin/products/{productId}/stock

Body

{
  "adjustment": -2
}

Rules

Final stock must be ≥ 0

9. Cart System (CUSTOMER ONLY)
9.1 POST /cart/items

Body

{
  "product_id": "UUID",
  "quantity": 2
}

Logic

Product must exist & active

Quantity ≤ available stock

Merge if already exists

9.2 DELETE /cart/items/{itemId}

Removes item from cart.

9.3 GET /cart

Response

{
  "items": [
    {
      "product_id": "UUID",
      "name": "string",
      "price": 100,
      "quantity": 2
    }
  ],
  "total_estimated": 200
}
10. Order Processing
10.1 POST /orders/place

Transactional Flow

Ensure cart not empty

Lock product rows

Validate stock

Deduct stock

Create order

Create order_items

Clear cart

Commit transaction

10.2 POST /orders/{orderId}/cancel

Rules

Allowed only within configured time window

Restore stock

Increment cancelled_orders_count

Block user if threshold exceeded

10.3 GET /orders

Returns order history for user.

11. Fraud Prevention
Cancellation Abuse

Track cancellation count

Configurable threshold (e.g. 3)

Action:

Disable ordering

OR deactivate user

12. Business Rules (Mandatory)

Orders cannot exceed stock

Order total is immutable

Price snapshot stored

One active cart per user

Stock updates must be atomic

13. Error Handling
Code	Meaning
400	Bad input
401	Unauthorized
403	Forbidden
404	Not found
409	Stock conflict
422	Business rule violation
14. Non-Functional Requirements

Transactions required for stock updates

Index all foreign keys

Use UUIDs everywhere

No hard deletes except carts

Logs for order placement & cancellation


### Important
After creating an endpoint, remember to add it's postman style request in postman.json file. 
I will import that file in postman to have the endpoints and test them.

Remember, I want to keep admin session seperated. So, use admin_jwt_token variable for admin endpoints, jwt_token for customer endpoints.