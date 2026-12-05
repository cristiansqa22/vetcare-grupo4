<<<<<<< HEAD
﻿-- REPORTE 1 (JOIN 3+ tablas): Ventas, clientes, productos y categorias
SELECT
  t1.id AS venta,
  t1.sold_at,
  t2.first_name || ' ' || t2.last_name AS cliente,
  t4.name AS producto,
  t5.name AS categoria,
  t3.quantity,
  t3.unit_price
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

-- REPORTE 2 (LEFT JOIN): Productos del catalogo que nunca se han vendido
SELECT
  t1.id,
  t1.sku,
  t1.name,
  t1.stock
FROM vetcare.products t1
LEFT JOIN vetcare.sale_items t2
  ON t2.product_id = t1.id
WHERE t2.id IS NULL
ORDER BY t1.name ASC;
=======
-- ============================================================================
-- VetCare — Grupo 4 (Tabla asignada: vetcare.products - Módulo Tienda)
-- Archivo: sql/reportes.sql
-- ============================================================================

-- REPORTE 1 (JOIN de 3 o más tablas)
-- ¿Qué productos se han vendido, a qué cliente y de qué categoría?
SELECT s.id AS venta,
       s.sold_at AS fecha_venta,
       cl.first_name || ' ' || cl.last_name AS cliente,
       p.name AS producto,
       c.name AS categoria,
       si.quantity AS cantidad,
       si.unit_price AS precio_unitario
FROM vetcare.sales s
JOIN vetcare.clients cl    ON cl.id = s.client_id
JOIN vetcare.sale_items si ON si.sale_id = s.id
JOIN vetcare.products p    ON p.id = si.product_id
JOIN vetcare.categories c  ON c.id = p.category_id
ORDER BY s.sold_at DESC;

-- REPORTE 2 (LEFT JOIN)
-- ¿Qué productos del catálogo nunca se han vendido?
SELECT p.id,
       p.sku,
       p.name AS producto,
       c.name AS categoria,
       p.sale_price AS precio_venta,
       p.stock
FROM vetcare.products p
JOIN vetcare.categories c       ON c.id = p.category_id
LEFT JOIN vetcare.sale_items si ON si.product_id = p.id
WHERE si.id IS NULL
ORDER BY p.name;

-- REPORTE 3 (Funciones de agregación + GROUP BY)
-- ¿Cuántas unidades se vendieron y cuánto se facturó por categoría?
SELECT c.name AS categoria,
       COUNT(DISTINCT si.sale_id) AS ventas_con_categoria,
       SUM(si.quantity) AS unidades_vendidas,
       SUM(si.quantity * si.unit_price) AS total_facturado
FROM vetcare.categories c
JOIN vetcare.products p    ON p.category_id = c.id
JOIN vetcare.sale_items si ON si.product_id = p.id
GROUP BY c.name
ORDER BY total_facturado DESC;

-- REPORTE 4 (GROUP BY + HAVING)
-- ¿Qué proveedores surten más de 5 productos distintos en el catálogo y cuánto stock acumulan?
SELECT s.name AS proveedor,
       COUNT(p.id) AS cantidad_productos,
       SUM(p.stock) AS stock_total
FROM vetcare.suppliers s
JOIN vetcare.products p ON p.supplier_id = s.id
GROUP BY s.name
HAVING COUNT(p.id) > 5
ORDER BY cantidad_productos DESC;
>>>>>>> 91c61f9d2964ea3a737039a596acef7365ca8493
