-- ============================================
-- Product Management Database Functions
-- ============================================
-- Run this file in PostgreSQL to create product-related functions
-- Usage: psql -d mahi_ecommerce_db -f src/database/products.sql
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- Function: Create a new product
-- ============================================
CREATE OR REPLACE FUNCTION create_product(
    p_name TEXT,
    p_description TEXT,
    p_price NUMERIC(10, 2),
    p_stock INTEGER
)
RETURNS TABLE (id UUID, name TEXT, description TEXT, price NUMERIC(10, 2), stock INTEGER, is_active BOOLEAN, created_at TIMESTAMP, updated_at TIMESTAMP)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    INSERT INTO products (id, name, description, price, stock, is_active, created_at, updated_at)
    VALUES (uuid_generate_v4(), p_name, p_description, p_price, p_stock, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    RETURNING *;
END;
$$;

-- ============================================
-- Function: Get all active products
-- ============================================
CREATE OR REPLACE FUNCTION get_all_products()
RETURNS TABLE (id UUID, name TEXT, description TEXT, price NUMERIC(10, 2), stock INTEGER, is_active BOOLEAN, created_at TIMESTAMP, updated_at TIMESTAMP)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT * FROM products WHERE is_active = true ORDER BY created_at DESC;
END;
$$;

-- ============================================
-- Function: Get product by ID
-- ============================================
CREATE OR REPLACE FUNCTION get_product_by_id(p_id UUID)
RETURNS TABLE (id UUID, name TEXT, description TEXT, price NUMERIC(10, 2), stock INTEGER, is_active BOOLEAN, created_at TIMESTAMP, updated_at TIMESTAMP)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT * FROM products WHERE id = p_id;
END;
$$;

-- ============================================
-- Function: Update product
-- ============================================
CREATE OR REPLACE FUNCTION update_product(
    p_id UUID,
    p_name TEXT DEFAULT NULL,
    p_description TEXT DEFAULT NULL,
    p_price NUMERIC(10, 2) DEFAULT NULL,
    p_stock INTEGER DEFAULT NULL
)
RETURNS TABLE (id UUID, name TEXT, description TEXT, price NUMERIC(10, 2), stock INTEGER, is_active BOOLEAN, created_at TIMESTAMP, updated_at TIMESTAMP)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    UPDATE products
    SET 
        name = COALESCE(p_name, name),
        description = COALESCE(p_description, description),
        price = COALESCE(p_price, price),
        stock = COALESCE(p_stock, stock),
        updated_at = CURRENT_TIMESTAMP
    WHERE id = p_id AND is_active = true
    RETURNING *;
END;
$$;

-- ============================================
-- Function: Soft delete product
-- ============================================
CREATE OR REPLACE FUNCTION delete_product(p_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
    v_affected INTEGER;
BEGIN
    UPDATE products
    SET is_active = false, updated_at = CURRENT_TIMESTAMP
    WHERE id = p_id AND is_active = true;
    
    GET DIAGNOSTICS v_affected = ROW_COUNT;
    RETURN v_affected > 0;
END;
$$;

-- ============================================
-- Function: Adjust stock (add/subtract)
-- ============================================
CREATE OR REPLACE FUNCTION adjust_stock(p_id UUID, p_adjustment INTEGER)
RETURNS TABLE (id UUID, name TEXT, description TEXT, price NUMERIC(10, 2), stock INTEGER, is_active BOOLEAN, created_at TIMESTAMP, updated_at TIMESTAMP)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    UPDATE products
    SET 
        stock = stock + p_adjustment,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = p_id 
      AND is_active = true 
      AND (stock + p_adjustment) >= 0
    RETURNING *;
END;
$$;

-- ============================================
-- Function: Check stock availability
-- ============================================
CREATE OR REPLACE FUNCTION check_stock_availability(p_id UUID, p_quantity INTEGER)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
    v_stock INTEGER;
BEGIN
    SELECT stock INTO v_stock FROM products WHERE id = p_id AND is_active = true;
    RETURN v_stock >= p_quantity;
END;
$$;

-- ============================================
-- Function: Deduct stock (for orders)
-- ============================================
CREATE OR REPLACE FUNCTION deduct_stock(p_id UUID, p_quantity INTEGER)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
    v_affected INTEGER;
BEGIN
    UPDATE products
    SET stock = stock - p_quantity, updated_at = CURRENT_TIMESTAMP
    WHERE id = p_id AND is_active = true AND stock >= p_quantity;
    
    GET DIAGNOSTICS v_affected = ROW_COUNT;
    RETURN v_affected > 0;
END;
$$;

-- ============================================
-- Function: Restore stock (for cancellations)
-- ============================================
CREATE OR REPLACE FUNCTION restore_stock(p_id UUID, p_quantity INTEGER)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
    v_affected INTEGER;
BEGIN
    UPDATE products
    SET stock = stock + p_quantity, updated_at = CURRENT_TIMESTAMP
    WHERE id = p_id AND is_active = true;
    
    GET DIAGNOSTICS v_affected = ROW_COUNT;
    RETURN v_affected > 0;
END;
$$;

-- ============================================
-- Example Usage:
-- ============================================
-- SELECT * FROM create_product('Test Product', 'Description', 99.99, 100);
-- SELECT * FROM get_all_products();
-- SELECT * FROM get_product_by_id('some-uuid-here');
-- SELECT * FROM update_product('some-uuid-here', 'New Name', 'New Desc', 149.99, 50);
-- SELECT delete_stock('some-uuid-here');
-- SELECT * FROM adjust_stock('some-uuid-here', -10);
-- SELECT check_stock_availability('some-uuid-here', 5);
-- SELECT deduct_stock('some-uuid-here', 2);
-- SELECT restore_stock('some-uuid-here', 2);
-- ============================================
