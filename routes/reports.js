const express = require('express');
const reportsRouter = express.Router();
const databasePool = require('../db');

const salesDetailQuery = `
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
  ORDER BY T1.sold_at DESC
`;

const unsoldProductsQuery = `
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
  ORDER BY T1.name
`;

const salesByCategoryQuery = `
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
  ORDER BY total_facturado DESC
`;

const featuredSuppliersQuery = `
  SELECT
    T1.name AS proveedor,
    COUNT(T2.id) AS cantidad_productos,
    SUM(T2.stock) AS stock_total
  FROM vetcare.suppliers T1
  JOIN vetcare.products T2
    ON T2.supplier_id = T1.id
  GROUP BY T1.name
  HAVING COUNT(T2.id) > 5
  ORDER BY cantidad_productos DESC
`;

async function executeReportQuery(sqlQuery, reportName, errorMessage, httpResponse) {
  try {
    const queryResult = await databasePool.query(sqlQuery);
    return httpResponse.status(200).json(queryResult.rows);
  } catch (databaseError) {
    console.error(`Error en reporte ${reportName}:`, databaseError);
    return httpResponse.status(500).json({ error: errorMessage });
  }
}

async function getSoldProductsReport(httpRequest, httpResponse) {
  return executeReportQuery(
    salesDetailQuery,
    'productos-vendidos',
    'Error interno al generar el reporte de productos vendidos',
    httpResponse
  );
}

async function getUnsoldProductsReport(httpRequest, httpResponse) {
  return executeReportQuery(
    unsoldProductsQuery,
    'sin-ventas',
    'Error interno al generar el reporte de productos sin ventas',
    httpResponse
  );
}

async function getSalesByCategoryReport(httpRequest, httpResponse) {
  return executeReportQuery(
    salesByCategoryQuery,
    'ventas-categoria',
    'Error interno al generar el reporte de ventas por categoria',
    httpResponse
  );
}

async function getFeaturedSuppliersReport(httpRequest, httpResponse) {
  return executeReportQuery(
    featuredSuppliersQuery,
    'proveedores-destacados',
    'Error interno al generar el reporte de proveedores destacados',
    httpResponse
  );
}

// REPORTE 1 (JOIN de 3 o mas tablas)
reportsRouter.get('/productos-vendidos', getSoldProductsReport);

// REPORTE 2 (LEFT JOIN)
reportsRouter.get('/sin-ventas', getUnsoldProductsReport);

// REPORTE 3 (Funciones de agregacion + GROUP BY)
reportsRouter.get('/ventas-categoria', getSalesByCategoryReport);

// REPORTE 4 (GROUP BY + HAVING)
reportsRouter.get('/proveedores-destacados', getFeaturedSuppliersReport);

module.exports = reportsRouter;