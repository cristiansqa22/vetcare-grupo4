const express = require('express');
const router = express.Router();
const database = require('../db');


router.get('/', async (request, response) => {      //obtener todos los productos
 const searchText = request.query.search || '';
  const searchPattern = `%${searchText}%`;
  const categoryId = request.query.category_id
    ? parseInt(request.query.category_id, 10)
    : null;

  try {
    const queryResult = await database.query(
      `SELECT t1.id,
              t1.sku,
              t1.name,
              t1.sale_price,
              t1.stock,
              t1.is_active,
              t2.id   AS category_id,
              t2.name AS category_name,
              t3.id   AS supplier_id,
              t3.name AS supplier_name
       FROM vetcare.products t1
       JOIN vetcare.categories t2 ON t2.id = t1.category_id
       JOIN vetcare.suppliers  t3 ON t3.id = t1.supplier_id
       WHERE (t1.name ILIKE $1 OR t1.sku ILIKE $1)
         AND ($2::int IS NULL OR t1.category_id = $2)
       ORDER BY t1.name ASC`,
      [searchPattern, categoryId]
    );

    return response.status(200).json(queryResult.rows);
  } catch (databaseError) {
    return handleDatabaseError(databaseError, response);
  }
});


router.get('/:id', async (request, response) => {       //obtener productos por id
  const productId = request.params.id;

  try {
    const queryResult = await database.query(
      `SELECT t1.id,
              t1.sku,
              t1.name,
              t1.sale_price,
              t1.stock,
              t1.is_active,
              t1.category_id,
              t2.name AS category_name,
              t1.supplier_id,
              t3.name AS supplier_name
       FROM vetcare.products t1
       JOIN vetcare.categories t2 ON t2.id = t1.category_id
       JOIN vetcare.suppliers  t3 ON t3.id = t1.supplier_id
       WHERE t1.id = $1`,
      [productId]
    );

    if (queryResult.rows.length === 0) {
      return response.status(404).json({
        status: 404,
        error: 'Producto no encontrado'
      });
    }

    return response.status(200).json(queryResult.rows[0]);
  } catch (databaseError) {
    return handleDatabaseError(databaseError, response);
  }
});


router.post('/', async (request, response) => {         //crear un producto
  const {
    sku,
    name,
    category_id,
    supplier_id,
    sale_price,
    stock = 0,
    is_active = true
  } = request.body;

  const validationErrorMessage = validateProductFields({
    sku,
    name,
    category_id,
    supplier_id,
    sale_price,
    stock
  });

  if (validationErrorMessage) {
    return response.status(400).json({
      status: 400,
      error: validationErrorMessage
    });
  }

  try {
    const insertResult = await database.query(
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

    return response.status(201).json(insertResult.rows[0]);
  } catch (databaseError) {
    return handleDatabaseError(databaseError, response);
  }
});

router.put('/:id', async (request, response) => {          //actualizar un producto
  const productId = request.params.id;
  const {
    sku,
    name,
    category_id,
    supplier_id,
    sale_price,
    stock,
    is_active = true
  } = request.body;

  const validationErrorMessage = validateProductFields({
    sku,
    name,
    category_id,
    supplier_id,
    sale_price,
    stock
  });

  if (validationErrorMessage) {
    return response.status(400).json({
      status: 400,
      error: validationErrorMessage
    });
  }

  try {
    const updateResult = await database.query(
      `UPDATE vetcare.products
       SET name = $1,
           category_id = $2,
           supplier_id = $3,
           sale_price = $4,
           stock = $5,
           is_active = $6
       WHERE id = $7
       RETURNING *`,
      [
        name.trim(),
        category_id,
        supplier_id,
        sale_price,
        stock,
        is_active,
        productId
      ]
    );

    if (updateResult.rows.length === 0) {
      return response.status(404).json({
        status: 404,
        error: 'Producto no encontrado'
      });
    }

    return response.status(200).json(updateResult.rows[0]);
  } catch (databaseError) {
    return handleDatabaseError(databaseError, response);
  }
});

router.delete('/:id', async (request, response) => {          //eliminar un producto
  const productId = request.params.id;

  try {
    const deleteResult = await database.query(
      'DELETE FROM vetcare.products WHERE id = $1',
      [productId]
    );

    if (deleteResult.rowCount === 0) {
      return response.status(404).json({
        status: 404,
        error: 'Producto no encontrado'
      });
    }

    return response.status(200).json({
      status: 200,
      mensaje: 'Producto eliminado correctamente'
    });
  } catch (databaseError) {
    return handleDatabaseError(databaseError, response);
  }
});


function validateProductFields({ sku, name, category_id, supplier_id, sale_price, stock }) {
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


function handleDatabaseError(databaseError, response) {
  if (databaseError.code === '23505') {
    return response.status(409).json({
      status: 409,
      error: 'Ya existe un producto con ese SKU'
    });
  }
  if (databaseError.code === '23503' && databaseError.message.includes('sale_items')) {
    return response.status(409).json({
      status: 409,
      error: 'No se puede eliminar: el producto tiene ventas registradas'
    });
  }
  if (databaseError.code === '23503') {
    return response.status(400).json({
      status: 400,
      error: 'La categoría o el proveedor seleccionado no existe'
    });
  }
  if (databaseError.code === '23514') {
    return response.status(400).json({
      status: 400,
      error: 'El precio o el stock no cumplen con los valores permitidos'
    });
  }
  if (databaseError.code === '22P02') {
    return response.status(400).json({
      status: 400,
      error: 'El identificador proporcionado no es válido'
    });
  }
  if (databaseError.code === '23502') {
    return response.status(400).json({
      status: 400,
      error: 'Faltan campos obligatorios'
    });
  }

  console.error('Error en products:', databaseError);
  return response.status(500).json({
    status: 500,
    error: 'Error interno del servidor'
  });
}

module.exports = router;