-- ============================================================================
-- PROYECTO VETCARE - GRUPO 4: CRUD DE LA TABLA vetcare.products
-- Consultas escritas a mano y parametrizadas ($1, $2...)
-- ============================================================================

-- 1. LISTAR Y BUSCAR PRODUCTOS (GET /api/products?search=...&category_id=...)
SELECT t1.id,
       t1.sku,
       t1.name,
       t1.sale_price,
       t1.stock,
       t1.is_active,
       t2.id   AS category_id,
       t2.name AS category_name,
       t3.id   AS supplier_id,
       t3.name AS supplier_name
FROM vetcare.products t1
JOIN vetcare.categories t2 ON t2.id = t1.category_id
JOIN vetcare.suppliers  t3 ON t3.id = t1.supplier_id
WHERE (t1.name ILIKE $1 OR t1.sku ILIKE $1)
  AND ($2::int IS NULL OR t1.category_id = $2)
ORDER BY t1.name ASC;

-- 2. CONSULTAR UN PRODUCTO POR ID (GET /api/products/:id)
SELECT t1.id,
       t1.sku,
       t1.name,
       t1.sale_price,
       t1.stock,
       t1.is_active,
       t1.category_id,
       t2.name AS category_name,
       t1.supplier_id,
       t3.name AS supplier_name
FROM vetcare.products t1
JOIN vetcare.categories t2 ON t2.id = t1.category_id
JOIN vetcare.suppliers  t3 ON t3.id = t1.supplier_id
WHERE t1.id = $1;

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