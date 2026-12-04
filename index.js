const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./db');
const productsRouter = require('./routes/products');
const reportsRouter = require('./routes/reports');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Servir el frontend (HTML, CSS y JS) desde la carpeta public/
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/status', (req, res) => {
  res.json({ message: 'API de VetCare activa' });
});

// Rutas auxiliares
app.get('/api/categories', async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT id, name FROM vetcare.categories ORDER BY name ASC'
    );
    res.json(rows);
  } catch (error) {
    console.error('Error al obtener categorías:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

app.get('/api/suppliers', async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT id, tax_id, name, contact_name, phone, email, city FROM vetcare.suppliers ORDER BY name ASC'
    );
    res.json(rows);
  } catch (error) {
    console.error('Error al obtener proveedores:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Módulo principal: CRUD de Productos (Grupo 4)
app.use('/api/products', productsRouter);
app.use('/api/reports', reportsRouter);
app.listen(PORT, () => {
  console.log('Servidor corriendo en http://localhost:' + PORT);
});