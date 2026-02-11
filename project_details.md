# Project Overview
The Mini E-Commerce API is a backend system designed to simulate a basic online shopping platform. This project focuses on authentication, role-based access control, product management, cart operations, and order processing while ensuring proper business logic and data consistency.

## Functional Requirements
### Authentication & Authorization
1) User Registration
2) User Login

**Role-based access control:**
- Admin
- Customer

Note: Prevent fraudulent behavior (e.g., repeated order cancellations causing stock misuse)

### 📦 Product Management (Admin Only)
1) Add new products
2) Update product details
3) Delete products
4) Manage and update product stock

### 🛍️ Customer Features
1) Add product to cart
2) Remove product from cart
3) Place order

### 🧱 Core Entities
Your system should include the following entities:
1) User
2) Product
3) Cart
4) Order
5) OrderItems

## 📏 Business Rules (Important)
- Customers cannot order more than the available stock.
- Order total must be calculated on the backend.
- Prevent Negative Inventory.
- Deduct Product Stock only after order successfully placed.
- Ensure data consistency across operations.