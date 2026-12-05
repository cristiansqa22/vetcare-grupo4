const express = require('express');
const cors = require('cors');
const path = require('path');
const databasePool = require('./db');
const productsRouter = require('./routes/products');
const reportsRouter = require('./routes/reports');
require('dotenv').config();

const expressApp = express();
const serverPort = process.env.PORT || 3000;

expressApp.use(cors());
expressApp.use(express.json());
expressApp.use(express.static(path.join(__dirname, 'public')));

expressApp.get('/api/health', (httpRequest, httpResponse) => {
  httpResponse.status(200).json({ message: 'API de VetCare activa' });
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

expressApp.use('/api/sale-items', productsRouter);
expressApp.use('/api/products', productsRouter);
expressApp.use('/api/reports', reportsRouter);

expressApp.listen(serverPort, () => {
  console.log('Servidor corriendo en http://localhost:' + serverPort);
});
