const express = require('express');
const router = express.Router();
const db = require('../db');

// 1. GET /api/products - Listar todos los productos con JOIN + búsqueda y filtro por categoría
router.get('/', async (req, res) => {
  const q = `%${req.query.q || ''}%`;
  const categoryId = req.query.category_id ? parseInt(req.query.category_id, 10) : null;

  try {
    const { rows } = await db.query(
      `SELECT p.id, p.sku, p.name, p.sale_price, p.stock, p.is_active,
              c.id AS category_id, c.name AS category_name,
              s.id AS supplier_id, s.name AS supplier_name
       FROM vetcare.products p
       JOIN vetcare.categories c ON c.id = p.category_id
       JOIN vetcare.suppliers  s ON s.id = p.supplier_id
       WHERE (p.name ILIKE $1 OR p.sku ILIKE $1)
         AND ($2::int IS NULL OR p.category_id = $2)
       ORDER BY p.name ASC`,
      [q, categoryId]
    );
    res.json(rows);
  } catch (error) {
    manejarError(error, res);
  }
});

// 2. GET /api/products/:id - Obtener un producto por ID
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT p.*,
              c.name AS category_name,
              s.name AS supplier_name
       FROM vetcare.products p
       JOIN vetcare.categories c ON c.id = p.category_id
       JOIN vetcare.suppliers  s ON s.id = p.supplier_id
       WHERE p.id = $1`,
      [req.params.id]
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
      [sku.trim(), name.trim(), category_id, supplier_id, sale_price, stock, is_active]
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

// 5. DELETE /api/products/:id - Eliminar producto
router.delete('/:id', async (req, res) => {
  try {
    const { rowCount } = await db.query(
      'DELETE FROM vetcare.products WHERE id = $1',
      [req.params.id]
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

// Traducción de errores de PostgreSQL a mensajes claros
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
  if (error.code === '22P02') {
    return res.status(400).json({ error: 'El identificador proporcionado no es válido' });
  }
  if (error.code === '23502') {
    return res.status(400).json({ error: 'Faltan campos obligatorios' });
  }
  console.error('Error en products:', error);
  return res.status(500).json({ error: 'Error interno del servidor' });
}

module.exports = router;