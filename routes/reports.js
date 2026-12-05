const express = require('express');
const reportsRouter = express.Router();
const databasePool = require('../db');

// GET /api/reports/sales-detail - Reporte 1: JOIN de multiples tablas
reportsRouter.get('/sales-detail', async (httpRequest, httpResponse) => {
  try {
    const salesReportQuery = `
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
      ORDER BY t1.sold_at DESC
    `;

    const queryResult = await databasePool.query(salesReportQuery);
    return httpResponse.status(200).json(queryResult.rows);
  } catch (databaseError) {
    console.error('Error al generar Reporte 1:', databaseError);
    return httpResponse.status(500).json({ error: 'Error interno del servidor' });
  }
});

// GET /api/reports/unsold-products - Reporte 2: LEFT JOIN productos sin ventas
reportsRouter.get('/unsold-products', async (httpRequest, httpResponse) => {
  try {
    const unsoldProductsQuery = `
      SELECT
        t1.id,
        t1.sku,
        t1.name,
        t1.stock
      FROM vetcare.products t1
      LEFT JOIN vetcare.sale_items t2
        ON t2.product_id = t1.id
      WHERE t2.id IS NULL
      ORDER BY t1.name ASC
    `;

    const queryResult = await databasePool.query(unsoldProductsQuery);
    return httpResponse.status(200).json(queryResult.rows);
  } catch (databaseError) {
    console.error('Error al generar Reporte 2:', databaseError);
    return httpResponse.status(500).json({ error: 'Error interno del servidor' });
  }
});

module.exports = reportsRouter;
