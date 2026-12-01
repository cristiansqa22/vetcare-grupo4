const express = require('express');
const router = express.Router();
const db = require('../db');

// 1. GET /api/products - Listar productos con JOIN, filtros, orden y paginación
router.get('/', async (req, res) => {
  try {
    const {
      q,
      category_id,
      supplier_id,
      min_price,
      max_price,
      is_active = 'true',
      sort = 'name_asc',
      limit = 20,
      offset = 0
    } = req.query;

    const conditions = [];
    const values = [];

    if (is_active !== 'all') {
      values.push(is_active === 'true');
      conditions.push(`p.is_active = $${values.length}`);
    }

    if (q) {
      values.push(`%${q}%`);
      conditions.push(`(p.name ILIKE $${values.length} OR p.sku ILIKE $${values.length})`);
    }

    if (category_id) {
      values.push(parseInt(category_id, 10));
      conditions.push(`p.category_id = $${values.length}`);
    }

    if (supplier_id) {
      values.push(parseInt(supplier_id, 10));
      conditions.push(`p.supplier_id = $${values.length}`);
    }

    if (min_price) {
      values.push(parseFloat(min_price));
      conditions.push(`p.sale_price >= $${values.length}`);
    }

    if (max_price) {
      values.push(parseFloat(max_price));
      conditions.push(`p.sale_price <= $${values.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let orderBy = 'p.name ASC';
    if (sort === 'name_desc') orderBy = 'p.name DESC';
    if (sort === 'price_asc') orderBy = 'p.sale_price ASC';
    if (sort === 'price_desc') orderBy = 'p.sale_price DESC';

    const parsedLimit = parseInt(limit, 10) || 20;
    const parsedOffset = parseInt(offset, 10) || 0;
    const filterValues = [...values];

    values.push(parsedLimit);
    const limitParamIndex = values.length;
    values.push(parsedOffset);
    const offsetParamIndex = values.length;

    const queryText = `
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
      ${whereClause}
      ORDER BY ${orderBy}
      LIMIT $${limitParamIndex} OFFSET $${offsetParamIndex}
    `;

    const countQuery = `
      SELECT COUNT(*) AS total
      FROM vetcare.products p
      ${whereClause}
    `;

    const { rows } = await db.query(queryText, values);
    const countResult = await db.query(countQuery, filterValues);

    res.json({
      total: parseInt(countResult.rows[0].total, 10),
      limit: parsedLimit,
      offset: parsedOffset,
      items: rows
    });
  } catch (error) {
    manejarError(error, res);
  }
});

// 2. GET /api/products/:id - Obtener un producto por ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { rows } = await db.query(
      `SELECT
        p.*,
        c.name AS category_name,
        s.name AS supplier_name
       FROM vetcare.products p
       JOIN vetcare.categories c ON p.category_id = c.id
       JOIN vetcare.suppliers s ON p.supplier_id = s.id
       WHERE p.id = $1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    res.json(rows[0]);
  } catch (error) {
    manejarError(error, res);
  }
});

// 3. POST /api/products - Crear nuevo producto
router.post('/', async (req, res) => {
  const {
    sku,
    name,
    category_id,
    supplier_id,
    sale_price,
    stock = 0,
    is_active = true
  } = req.body;

  const errorValidacion = validarProducto({ sku, name, category_id, supplier_id, sale_price, stock });
  if (errorValidacion) {
    return res.status(400).json({ error: errorValidacion });
  }

  try {
    const { rows } = await db.query(
      `INSERT INTO vetcare.products
        (sku, name, category_id, supplier_id, sale_price, stock, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        sku.trim(),
        name.trim(),
        category_id,
        supplier_id,
        sale_price,
        stock,
        is_active
      ]
    );

    res.status(201).json(rows[0]);
  } catch (error) {
    manejarError(error, res);
  }
});

// 4. PUT /api/products/:id - Actualizar producto existente
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const {
    sku,
    name,
    category_id,
    supplier_id,
    sale_price,
    stock,
    is_active = true
  } = req.body;

  const errorValidacion = validarProducto({ sku, name, category_id, supplier_id, sale_price, stock });
  if (errorValidacion) {
    return res.status(400).json({ error: errorValidacion });
  }

  try {
    const { rows } = await db.query(
      `UPDATE vetcare.products
       SET sku = $1,
           name = $2,
           category_id = $3,
           supplier_id = $4,
           sale_price = $5,
           stock = $6,
           is_active = $7
       WHERE id = $8
       RETURNING *`,
      [sku.trim(), name.trim(), category_id, supplier_id, sale_price, stock, is_active, id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    res.json(rows[0]);
  } catch (error) {
    manejarError(error, res);
  }
});

// 5. DELETE /api/products/:id - Eliminar producto (con protección de llave foránea)
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { rowCount } = await db.query(
      'DELETE FROM vetcare.products WHERE id = $1',
      [id]
    );

    if (rowCount === 0) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    res.json({ mensaje: 'Producto eliminado correctamente' });
  } catch (error) {
    manejarError(error, res);
  }
});

// Validación de reglas de negocio (Reto del Grupo 4: precio y stock)
function validarProducto({ sku, name, category_id, supplier_id, sale_price, stock }) {
  if (!sku || !String(sku).trim() || !name || !String(name).trim()) {
    return 'El SKU y el nombre del producto son obligatorios';
  }
  if (!category_id || !supplier_id) {
    return 'Debes seleccionar una categoría y un proveedor';
  }
  if (sale_price === undefined || sale_price === null || !(Number(sale_price) > 0)) {
    return 'El precio de venta debe ser mayor que 0';
  }
  if (stock === undefined || stock === null || !Number.isInteger(Number(stock)) || Number(stock) < 0) {
    return 'El stock debe ser un número entero mayor o igual a 0';
  }
  return null;
}

// Manejo de errores de PostgreSQL
function manejarError(error, res) {
  if (error.code === '23505') {
    return res.status(409).json({ error: 'Ya existe un producto con ese SKU' });
  }
  if (error.code === '23503' && error.message.includes('sale_items')) {
    return res.status(409).json({ error: 'No se puede eliminar: el producto tiene ventas registradas' });
  }
  if (error.code === '23503') {
    return res.status(400).json({ error: 'La categoría o el proveedor seleccionado no existe' });
  }
  if (error.code === '23514') {
    return res.status(400).json({ error: 'El precio o el stock no cumplen con los valores permitidos' });
  }
  console.error('Error en products:', error);
  return res.status(500).json({ error: 'Error interno del servidor' });
}

module.exports = router;