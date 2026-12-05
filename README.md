<<<<<<< HEAD
﻿# VetCare - Grupo 4 (Bases de Datos I)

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
=======
# VetCare — Módulo de Gestión de Productos (Grupo 4)

Aplicación web para la gestión del inventario de la clínica veterinaria **VetCare** sobre PostgreSQL en Neon, desarrollada con arquitectura de tres capas y consultas SQL escritas a mano y parametrizadas (**sin ORM**).

- **Curso:** Bases de Datos I (`BDIGB-`)
- **Docente:** Juan Alejandro Carrillo Jaimes
- **Tabla asignada:** `vetcare.products` (Módulo Tienda)
- **Base de datos y seguridad:** esquema `vetcare`, conexión vía SSL usando exclusivamente el usuario de mínimo privilegio `vetcare_app`.

## Integrantes

| Integrante | Responsabilidades principales |
| :--- | :--- |
| **Cristian Quiroga** | Despliegue en Neon (scripts `00` al `03`), configuración del repositorio, conexión `db/index.js` y rutas auxiliares (`/api/categories`, `/api/suppliers`). |
| **Sergio Andrés Chaparro** | Backend CRUD completo de `vetcare.products` (`routes/products.js`), validaciones de precio y stock, traducción de errores PostgreSQL (`23505`, `23503`, `23514`) y `sql/crud.sql`. |
| **David Alberto Gómez Veloza** | Frontend completo en `public/` (HTML5, CSS3 y JavaScript con `fetch()`): listado, búsqueda, filtro por categoría, formulario crear/editar y página de reportes. |
| **Roberth Arley López Joves** | Los 4 endpoints de reportes (`routes/reports.js`), `sql/reportes.sql`, pruebas QA de la API en Thunder Client y `README.md`. |

## Tecnologías utilizadas

- **Base de datos:** PostgreSQL en Neon (esquema `vetcare`)
- **Backend:** Node.js, Express, `pg` (SQL escrito a mano y parametrizado `$1, $2...`), `dotenv`, `cors`
- **Frontend:** HTML5, CSS3 y JavaScript (Vanilla JS con `fetch()`), servido desde `public/`

## Estructura del proyecto

```text
...
```

## Requisitos previos

- Node.js (v18 o superior)
- Acceso a la base de datos `vetcare` en Neon con el usuario `vetcare_app`

## Cómo ejecutar el proyecto localmente

1. Clonar el repositorio e ingresar a la carpeta:
   ```bash
   git clone [https://github.com/cristiansqa22/vetcare-grupo4.git](https://github.com/cristiansqa22/vetcare-grupo4.git)
   cd vetcare-grupo4
   ```

2. Instalar las dependencias:
   ```bash
   npm install
   ```

3. Crear un archivo `.env` en la raíz del proyecto tomando como referencia `.env.example` (el archivo `.env` está ignorado en `.gitignore` y nunca debe subirse a GitHub):
   ```env
   PORT=3000
   DATABASE_URL=postgresql://vetcare_app:TU_CONTRASEÑA@TU_HOST_NEON/vetcare?sslmode=require
   ```

4. Iniciar el servidor:
   ```bash
   node index.js
   ```

5. Abrir la aplicación en el navegador en **`http://localhost:3000`**.

## Endpoints de la API

### Estado y catálogos auxiliares
- `GET /api/status` — Verifica que la API esté activa.
- `GET /api/categories` — Lista categorías para el formulario y el filtro del listado.
- `GET /api/suppliers` — Lista proveedores para el formulario de productos.

### CRUD de productos (`vetcare.products`)
- `GET /api/products` — Lista productos con `JOIN` a `categories` y `suppliers`. Soporta búsqueda por nombre o SKU (`?q=texto`) y filtro por categoría (`?category_id=id`).
- `GET /api/products/:id` — Obtiene el detalle de un producto por ID.
- `POST /api/products` — Crea un producto validando `sale_price > 0`, `stock >= 0` entero y `sku` único (`409 Conflict` si el SKU ya existe).
- `PUT /api/products/:id` — Actualiza un producto existente con las mismas validaciones.
- `DELETE /api/products/:id` — Elimina un producto (`409 Conflict` si tiene ventas registradas en `sale_items`).

### Reportes de negocio (`sql/reportes.sql`)
1. `GET /api/reports/productos-vendidos` — **JOIN de 5 tablas:** historial de productos vendidos con cliente y categoría.
2. `GET /api/reports/sin-ventas` — **LEFT JOIN:** productos del catálogo que nunca se han vendido.
3. `GET /api/reports/ventas-categoria` — **Agregación + GROUP BY:** ventas, unidades vendidas y total facturado por categoría.
4. `GET /api/reports/proveedores-destacados` — **GROUP BY + HAVING:** proveedores que surten más de 5 productos distintos y su stock acumulado.

## Consultas SQL documentadas

- `sql/crud.sql` — Las 5 consultas parametrizadas del CRUD sobre `vetcare.products`.
- `sql/reportes.sql` — Las 4 consultas de reportes con su pregunta de negocio comentada (sin subconsultas).

## Capturas de pantalla

### Listado, búsqueda y filtros de productos


### Formulario crear / editar producto


### Manejo de errores controlados


### Página de reportes
>>>>>>> 91c61f9d2964ea3a737039a596acef7365ca8493
