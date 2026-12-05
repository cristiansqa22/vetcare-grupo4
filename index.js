const express = require('express');
const cors = require('cors');
const path = require('path');
<<<<<<< HEAD
const databasePool = require('./db');
const saleItemsRouter = require('./routes/saleItems');
=======
const db = require('./db');
const productsRouter = require('./routes/products');
>>>>>>> 91c61f9d2964ea3a737039a596acef7365ca8493
const reportsRouter = require('./routes/reports');
require('dotenv').config();

const expressApp = express();
const serverPort = process.env.PORT || 3000;

expressApp.use(cors());
expressApp.use(express.json());
expressApp.use(express.static(path.join(__dirname, 'public')));

<<<<<<< HEAD
expressApp.get('/api/health', (httpRequest, httpResponse) => {
  httpResponse.status(200).json({ message: 'API de VetCare activa' });
=======
// Servir el frontend (HTML, CSS y JS) desde la carpeta public/
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/status', (req, res) => {
  res.json({ message: 'API de VetCare activa' });
>>>>>>> 91c61f9d2964ea3a737039a596acef7365ca8493
});

expressApp.get('/api/categories', async (httpRequest, httpResponse) => {
  try {
    const queryResult = await databasePool.query(
      'SELECT t1.id, t1.name FROM vetcare.categories t1 ORDER BY t1.name ASC'
    );
    httpResponse.status(200).json(queryResult.rows);
  } catch (databaseError) {
    console.error('Error al obtener categorias:', databaseError);
    httpResponse.status(500).json({ error: 'Error interno del servidor' });
  }
});

expressApp.get('/api/suppliers', async (httpRequest, httpResponse) => {
  try {
    const queryResult = await databasePool.query(
      'SELECT t1.id, t1.tax_id, t1.name, t1.contact_name, t1.phone, t1.email, t1.city FROM vetcare.suppliers t1 ORDER BY t1.name ASC'
    );
    httpResponse.status(200).json(queryResult.rows);
  } catch (databaseError) {
    console.error('Error al obtener proveedores:', databaseError);
    httpResponse.status(500).json({ error: 'Error interno del servidor' });
  }
});

<<<<<<< HEAD
expressApp.use('/api/sale-items', saleItemsRouter);
expressApp.use('/api/reports', reportsRouter);

expressApp.listen(serverPort, () => {
  console.log('Servidor corriendo en http://localhost:' + serverPort);
});
=======
// Módulo principal: CRUD de Productos (Grupo 4)
app.use('/api/products', productsRouter);
app.use('/api/reports', reportsRouter);
app.listen(PORT, () => {
  console.log('Servidor corriendo en http://localhost:' + PORT);
});
>>>>>>> 91c61f9d2964ea3a737039a596acef7365ca8493
