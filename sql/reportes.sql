-- REPORTE 1 (JOIN 3+ tablas): Ventas, clientes, productos y categorias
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
