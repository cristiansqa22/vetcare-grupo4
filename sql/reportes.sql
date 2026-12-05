-- ============================================================================
-- VetCare - Grupo 4 (Tabla asignada: vetcare.products - Modulo Tienda)
-- Archivo: sql/reportes.sql
-- ============================================================================

-- REPORTE 1 (JOIN de 3 o mas tablas)
-- Que productos se han vendido, a que cliente y de que categoria?
SELECT
  t1.id AS venta,
  t1.sold_at AS fecha_venta,
  t2.first_name || ' ' || t2.last_name AS cliente,
  t4.name AS producto,
  t5.name AS categoria,
  t3.quantity AS cantidad,
  t3.unit_price AS precio_unitario
FROM vetcare.sales t1
JOIN vetcare.clients t2
  ON t2.id = t1.client_id
JOIN vetcare.sale_items t3
  ON t3.sale_id = t1.id
JOIN vetcare.products t4
  ON t4.id = t3.product_id
JOIN vetcare.categories t5
  ON t5.id = t4.category_id
ORDER BY t1.sold_at DESC;

-- REPORTE 2 (LEFT JOIN)
-- Que productos del catalogo nunca se han vendido?
SELECT
  t1.id,
  t1.sku,
  t1.name AS producto,
  t2.name AS categoria,
  t1.sale_price AS precio_venta,
  t1.stock
FROM vetcare.products t1
JOIN vetcare.categories t2
  ON t2.id = t1.category_id
LEFT JOIN vetcare.sale_items t3
  ON t3.product_id = t1.id
WHERE t3.id IS NULL
ORDER BY t1.name;

-- REPORTE 3 (Funciones de agregacion + GROUP BY)
-- Cuantas unidades se vendieron y cuanto se facturo por categoria?
SELECT
  t1.name AS categoria,
  COUNT(DISTINCT t3.sale_id) AS ventas_con_categoria,
  SUM(t3.quantity) AS unidades_vendidas,
  SUM(t3.quantity * t3.unit_price) AS total_facturado
FROM vetcare.categories t1
JOIN vetcare.products t2
  ON t2.category_id = t1.id
JOIN vetcare.sale_items t3
  ON t3.product_id = t2.id
GROUP BY t1.name
ORDER BY total_facturado DESC;

-- REPORTE 4 (GROUP BY + HAVING)
-- Que proveedores surten mas de 5 productos distintos en el catalogo y cuanto stock acumulan?
SELECT
  t1.name AS proveedor,
  COUNT(t2.id) AS cantidad_productos,
  SUM(t2.stock) AS stock_total
FROM vetcare.suppliers t1
JOIN vetcare.products t2
  ON t2.supplier_id = t1.id
GROUP BY t1.name
HAVING COUNT(t2.id) > 5
ORDER BY cantidad_productos DESC;
