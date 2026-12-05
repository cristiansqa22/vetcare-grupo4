-- ============================================================================
-- VetCare - Grupo 4 (Tabla asignada: vetcare.products - Modulo Tienda)
-- Archivo: sql/reportes.sql (ajusta esta ruta si la carpeta tiene otro nombre)
-- ============================================================================

-- REPORTE 1 (JOIN de 3 o mas tablas)
-- Que productos se han vendido, a que cliente y de que categoria?
SELECT
  T1.id AS venta,
  T1.sold_at AS fecha_venta,
  T2.first_name || ' ' || T2.last_name AS cliente,
  T4.name AS producto,
  T5.name AS categoria,
  T3.quantity AS cantidad,
  T3.unit_price AS precio_unitario
FROM vetcare.sales T1
JOIN vetcare.clients T2
  ON T2.id = T1.client_id
JOIN vetcare.sale_items T3
  ON T3.sale_id = T1.id
JOIN vetcare.products T4
  ON T4.id = T3.product_id
JOIN vetcare.categories T5
  ON T5.id = T4.category_id
ORDER BY T1.sold_at DESC;

-- REPORTE 2 (LEFT JOIN)
-- Que productos del catalogo nunca se han vendido?
SELECT
  T1.id,
  T1.sku,
  T1.name AS producto,
  T2.name AS categoria,
  T1.sale_price AS precio_venta,
  T1.stock
FROM vetcare.products T1
JOIN vetcare.categories T2
  ON T2.id = T1.category_id
LEFT JOIN vetcare.sale_items T3
  ON T3.product_id = T1.id
WHERE T3.id IS NULL
ORDER BY T1.name;

-- REPORTE 3 (Funciones de agregacion + GROUP BY)
-- Cuantas unidades se vendieron y cuanto se facturo por categoria?
SELECT
  T1.name AS categoria,
  COUNT(DISTINCT T3.sale_id) AS ventas_con_categoria,
  SUM(T3.quantity) AS unidades_vendidas,
  SUM(T3.quantity * T3.unit_price) AS total_facturado
FROM vetcare.categories T1
JOIN vetcare.products T2
  ON T2.category_id = T1.id
JOIN vetcare.sale_items T3
  ON T3.product_id = T2.id
GROUP BY T1.name
ORDER BY total_facturado DESC;

-- REPORTE 4 (GROUP BY + HAVING)
-- Que proveedores surten mas de 5 productos distintos en el catalogo y cuanto stock acumulan?
SELECT
  T1.name AS proveedor,
  COUNT(T2.id) AS cantidad_productos,
  SUM(T2.stock) AS stock_total
FROM vetcare.suppliers T1
JOIN vetcare.products T2
  ON T2.supplier_id = T1.id
GROUP BY T1.name
HAVING COUNT(T2.id) > 5
ORDER BY cantidad_productos DESC;