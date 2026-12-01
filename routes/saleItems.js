const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/sale-items (inventario de productos con filtros, orden y paginacion)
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
      LEFT JOIN vetcare.categories c ON p.category_id = c.id
      LEFT JOIN vetcare.suppliers s ON p.supplier_id = s.id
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
    console.error('Error al consultar articulos:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// GET /api/sale-items/:id - Obtener un producto por ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { rows } = await db.query(
      `SELECT
        p.*,
        c.name AS category_name,
        s.name AS supplier_name
       FROM vetcare.products p
       LEFT JOIN vetcare.categories c ON p.category_id = c.id
       LEFT JOIN vetcare.suppliers s ON p.supplier_id = s.id
       WHERE p.id = $1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Articulo no encontrado' });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error('Error al obtener articulo:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// POST /api/sale-items - Crear nuevo producto en inventario
router.post('/', async (req, res) => {
  try {
    const {
      sku,
      name,
      category_id,
      supplier_id,
      sale_price,
      stock,
      is_active
    } = req.body;

    if (!sku || !name || sale_price === undefined || !category_id || !supplier_id) {
      return res.status(400).json({
        error: 'Campos requeridos: sku, name, category_id, supplier_id, sale_price'
      });
    }

    const { rows } = await db.query(
      `INSERT INTO vetcare.products
        (sku, name, category_id, supplier_id, sale_price, stock, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        sku,
        name,
        category_id,
        supplier_id,
        sale_price,
        stock || 0,
        is_active !== undefined ? is_active : true
      ]
    );

    res.status(201).json(rows[0]);
  } catch (error) {
    console.error('Error al crear articulo:', error);
    if (error.code === '23505') {
      return res.status(400).json({ error: 'El SKU ya existe' });
    }
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// PUT /api/sale-items/:id - Actualizar producto
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      sku,
      name,
      category_id,
      supplier_id,
      sale_price,
      stock,
      is_active
    } = req.body;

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
      [sku, name, category_id, supplier_id, sale_price, stock, is_active, id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Articulo no encontrado' });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error('Error al actualizar articulo:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// DELETE /api/sale-items/:id - Desactivacion logica
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { rows } = await db.query(
      `UPDATE vetcare.products
       SET is_active = false
       WHERE id = $1
       RETURNING *`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Articulo no encontrado' });
    }

    res.json({ message: 'Articulo desactivado correctamente', item: rows[0] });
  } catch (error) {
    console.error('Error al desactivar articulo:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

module.exports = router;
