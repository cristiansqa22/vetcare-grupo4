-- ============================================================================
-- PROYECTO VETCARE - GRUPO 4: CRUD DE LA TABLA vetcare.products
-- Todas las consultas están diseñadas para ejecutarse parametrizadas ($1, $2...)
-- ============================================================================

-- 1. LISTAR Y BUSCAR PRODUCTOS (GET /api/products)
SELECT
  p.id,
  p.sku,
  p.name,
  p.sale_price,
  p.stock,
  p.is_active,
  c.id AS category_id,
  c.name AS category_name,
  s.id AS supplier_id,
  s.name AS supplier_name
FROM vetcare.products p
JOIN vetcare.categories c ON p.category_id = c.id
JOIN vetcare.suppliers s ON p.supplier_id = s.id
WHERE p.is_active = $1
  AND (p.name ILIKE $2 OR p.sku ILIKE $2)
ORDER BY p.name ASC
LIMIT $3 OFFSET $4;

-- 2. CONSULTAR UN PRODUCTO POR ID (GET /api/products/:id)
SELECT
  p.*,
  c.name AS category_name,
  s.name AS supplier_name
FROM vetcare.products p
JOIN vetcare.categories c ON p.category_id = c.id
JOIN vetcare.suppliers s ON p.supplier_id = s.id
WHERE p.id = $1;

-- 3. CREAR NUEVO PRODUCTO (POST /api/products)
INSERT INTO vetcare.products
  (sku, name, category_id, supplier_id, sale_price, stock, is_active)
VALUES ($1, $2, $3, $4, $5, $6, $7)
RETURNING *;

-- 4. ACTUALIZAR PRODUCTO EXISTENTE (PUT /api/products/:id)
UPDATE vetcare.products
SET sku = $1,
    name = $2,
    category_id = $3,
    supplier_id = $4,
    sale_price = $5,
    stock = $6,
    is_active = $7
WHERE id = $8
RETURNING *;

-- 5. ELIMINAR PRODUCTO (DELETE /api/products/:id)
DELETE FROM vetcare.products
WHERE id = $1;