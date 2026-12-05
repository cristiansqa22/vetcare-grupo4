const express = require('express');
const reportsRouter = express.Router();
const databasePool = require('../db');

const salesDetailQuery = `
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
  ORDER BY t1.sold_at DESC
`;

const unsoldProductsQuery = `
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
  ORDER BY t1.name
`;

const salesByCategoryQuery = `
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
  ORDER BY total_facturado DESC
`;

const featuredSuppliersQuery = `
  SELECT
    t1.name AS proveedor,
    COUNT(t2.id) AS cantidad_productos,
    SUM(t2.stock) AS stock_total
  FROM vetcare.suppliers t1
  JOIN vetcare.products t2
    ON t2.supplier_id = t1.id
  GROUP BY t1.name
  HAVING COUNT(t2.id) > 5
  ORDER BY cantidad_productos DESC
`;

// REPORTE 1 (JOIN de 3 o mas tablas)
reportsRouter.get('/productos-vendidos', async (httpRequest, httpResponse) => {
  try {
    const queryResult = await databasePool.query(salesDetailQuery);
    return httpResponse.status(200).json(queryResult.rows);
  } catch (databaseError) {
    console.error('Error en reporte productos-vendidos:', databaseError);
    return httpResponse.status(500).json({ error: 'Error interno al generar el reporte de productos vendidos' });
  }
});

reportsRouter.get('/sales-detail', async (httpRequest, httpResponse) => {
  try {
    const queryResult = await databasePool.query(salesDetailQuery);
    return httpResponse.status(200).json(queryResult.rows);
  } catch (databaseError) {
    console.error('Error en reporte sales-detail:', databaseError);
    return httpResponse.status(500).json({ error: 'Error interno al generar el reporte de ventas' });
  }
});

// REPORTE 2 (LEFT JOIN)
reportsRouter.get('/sin-ventas', async (httpRequest, httpResponse) => {
  try {
    const queryResult = await databasePool.query(unsoldProductsQuery);
    return httpResponse.status(200).json(queryResult.rows);
  } catch (databaseError) {
    console.error('Error en reporte sin-ventas:', databaseError);
    return httpResponse.status(500).json({ error: 'Error interno al generar el reporte de productos sin ventas' });
  }
});

reportsRouter.get('/unsold-products', async (httpRequest, httpResponse) => {
  try {
    const queryResult = await databasePool.query(unsoldProductsQuery);
    return httpResponse.status(200).json(queryResult.rows);
  } catch (databaseError) {
    console.error('Error en reporte unsold-products:', databaseError);
    return httpResponse.status(500).json({ error: 'Error interno al generar el reporte de productos sin ventas' });
  }
});

// REPORTE 3 (Funciones de agregacion + GROUP BY)
reportsRouter.get('/ventas-categoria', async (httpRequest, httpResponse) => {
  try {
    const queryResult = await databasePool.query(salesByCategoryQuery);
    return httpResponse.status(200).json(queryResult.rows);
  } catch (databaseError) {
    console.error('Error en reporte ventas-categoria:', databaseError);
    return httpResponse.status(500).json({ error: 'Error interno al generar el reporte de ventas por categoria' });
  }
});

// REPORTE 4 (GROUP BY + HAVING)
reportsRouter.get('/proveedores-destacados', async (httpRequest, httpResponse) => {
  try {
    const queryResult = await databasePool.query(featuredSuppliersQuery);
    return httpResponse.status(200).json(queryResult.rows);
  } catch (databaseError) {
    console.error('Error en reporte proveedores-destacados:', databaseError);
    return httpResponse.status(500).json({ error: 'Error interno al generar el reporte de proveedores destacados' });
  }
});

module.exports = reportsRouter;
