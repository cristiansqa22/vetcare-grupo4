# VetCare - Grupo 4 (Bases de Datos I)

## Estructura del proyecto
- public/: Frontend servido por Express (index.html, reportes.html, styles.css, app.js).
- db/: Conexion a PostgreSQL en Neon mediante Pool con el usuario vetcare_app.
- routes/: Rutas de la API (saleItems.js / products.js y reports.js).
- sql/: Scripts de base de datos y consultas (reportes.sql, crud.sql, scripts iniciales).
- index.js: Punto de entrada del servidor Express.

## Configuracion local
1. Instalar dependencias: npm install
2. Crear el archivo .env a partir de .env.example con PORT=3000 y DATABASE_URL.
3. Iniciar el servidor: node index.js

## Endpoints principales
- GET /api/categories
- GET /api/suppliers
- GET /api/sale-items (filtros, ordenamiento, paginacion y CRUD)
- GET /api/reports/sales-detail (Reporte 1 - JOIN de multiples tablas)
- GET /api/reports/unsold-products (Reporte 2 - LEFT JOIN de productos sin ventas)

## Scripts iniciales en Neon
- 00_database_roles.sql: Crea los roles vetcare_admin y vetcare_app.
- 01_schema.sql: Crea el esquema vetcare, tablas, PK, FK, UNIQUE y CHECK.
- 02_seed.sql: Inserta datos iniciales de prueba (categorias, proveedores, productos y ventas).
- 03_permissions.sql: Aplica minimo privilegio a vetcare_app sobre el esquema y tablas.
