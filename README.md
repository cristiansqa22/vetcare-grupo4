# VetCare — Módulo de Gestión de Productos (Grupo 4)

Aplicación web de gestión de inventario y reportes comerciales para el **Módulo Tienda** de la clínica veterinaria **VetCare**, construida sobre PostgreSQL en Neon con arquitectura de tres capas y consultas SQL escritas a mano y parametrizadas (**sin ORM**).

- **Curso:** Bases de Datos I (`BDIGB-`)
- **Docente:** Juan Alejandro Carrillo Jaimes
- **Tabla asignada:** `vetcare.products` (Módulo Tienda)
- **Base de datos y seguridad:** esquema `vetcare`, conexión vía SSL usando exclusivamente el usuario de mínimo privilegio `vetcare_app`.

## ¿De qué trata el proyecto y para qué funciona?

**VetCare** es el sistema de gestión de una clínica veterinaria que, además de atender consultas médicas, opera una tienda con catálogo de productos (alimentos, medicamentos, accesorios e insumos) suministrados por distintos proveedores y organizados por categorías.

Este módulo resuelve la **administración diaria del inventario de la tienda y el análisis de sus ventas**, permitiendo al personal de la clínica operar sobre la base de datos de forma segura desde el navegador sin interactuar directamente con SQL. En concreto, la aplicación sirve para:

- **Administrar el catálogo de productos (CRUD completo):** registrar nuevos productos, consultar su detalle, actualizar precios, existencias o proveedor, y eliminar artículos cuando no comprometen el historial comercial.
- **Encontrar productos rápidamente:** buscar en tiempo real por nombre o código `SKU`, filtrar por categoría y navegar el inventario mediante paginación (10 productos por página).
- **Controlar el inventario y el historial de ventas:** resaltar visualmente los productos con stock bajo (5 unidades o menos) y permitir marcar artículos como **activos o inactivos**, retirándolos del catálogo de venta sin borrar su registro histórico.
- **Proteger la integridad de los datos:** validar reglas de negocio tanto en el navegador como en el servidor y la base de datos (precios mayores a cero, stock entero no negativo, `SKU` único y bloqueo de eliminación para productos que ya tienen ventas registradas).
- **Apoyar la toma de decisiones con reportes de negocio:** consultar en tiempo real el detalle de ventas realizadas, detectar productos sin rotación, medir la facturación por categoría e identificar los proveedores con mayor presencia en el catálogo.

## Integrantes

| Integrante | Rol | Responsabilidades principales |
| :--- | :--- | :--- |
| **Cristian Quiroga** | Base de datos | Despliegue en Neon (scripts `00` al `03`), configuración del repositorio, conexión SSL en `db/index.js` y rutas auxiliares (`/api/health`, `/api/categories`, `/api/suppliers`). |
| **Sergio Andrés Chaparro** | Backend | CRUD completo de `vetcare.products` (`routes/products.js`), validaciones de precio y stock, traducción de errores PostgreSQL (`23505`, `23503`, `23514`, `22P02`, `23502`) y `sql/crud.sql`. |
| **David Alberto Gómez Veloza** | Frontend | Interfaz completa en `public/` (HTML5, CSS3 y JavaScript con `fetch()`): listado paginado, búsqueda, filtro por categoría, formulario modal crear/editar, alertas con código HTTP y página de reportes. |
| **Roberth Arley López Joves** | Reportes, QA y Documentación | Los 4 endpoints de reportes (`routes/reports.js`), `sql/reportes.sql`, pruebas QA de la API y documentación (`README.md`). |

## Tecnologías utilizadas

- **Base de datos:** PostgreSQL en Neon (esquema `vetcare`, usuario `vetcare_app`)
- **Backend:** Node.js, Express 5, `pg` (SQL escrito a mano, parametrizado con `$1, $2...` y alias secuenciales `T1, T2...`), `dotenv`, `cors`
- **Frontend:** HTML5, CSS3 y JavaScript (Vanilla JS con `fetch()`), servido como contenido estático desde `public/`

## Estructura del proyecto

```text
vetcare-grupo4/
├── db/
│   └── index.js             # Conexión Pool (pg) con DATABASE_URL de vetcare_app y SSL
├── public/
│   ├── css/
│   │   └── styles.css       # Estilos de la aplicación (CSS3)
│   ├── js/
│   │   ├── api.js           # Cliente HTTP con fetch() hacia /api/... y manejo de errores
│   │   ├── products.js      # Lógica del CRUD, búsqueda, filtro por categoría y paginación
│   │   └── reportes.js      # Carga y renderizado dinámico de los 4 reportes de negocio
│   ├── index.html           # Pantalla principal de gestión de productos
│   └── reportes.html        # Página de reportes de la tienda
├── routes/
│   ├── products.js          # CRUD parametrizado de vetcare.products y manejo de errores BD
│   └── reports.js           # 4 endpoints GET de reportes de negocio
├── sql/
│   ├── crud.sql             # Las 5 consultas SQL parametrizadas del CRUD
│   └── reportes.sql         # Las 4 consultas de reporte comentadas (sin subconsultas)
├── .env.example             # Plantilla de variables de entorno sin contraseñas
├── .gitignore               # Excluye node_modules/ y .env
├── index.js                 # Servidor Express, archivos estáticos y montaje de rutas
├── package.json
├── package-lock.json
└── README.md
```

## Scripts iniciales ejecutados en Neon

La base de datos `vetcare` se inicializó en Neon ejecutando en orden los scripts del proyecto:

- `00_database_roles.sql`: crea los roles `vetcare_admin` y `vetcare_app`.
- `01_schema.sql`: crea el esquema `vetcare`, tablas y restricciones (`PK`, `FK`, `UNIQUE`, `CHECK`).
- `02_seed.sql`: inserta datos iniciales de prueba (categorías, proveedores, productos, clientes y ventas).
- `03_permissions.sql`: aplica el principio de mínimo privilegio al usuario `vetcare_app`.

## Requisitos previos

- **Node.js v18 o superior** (incluye `npm`; requerido por Express 5)
- **Git** (para clonar el repositorio)
- **Credenciales de conexión a Neon** con el usuario `vetcare_app` para configurar `.env`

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

3. Crear un archivo `.env` en la raíz del proyecto tomando como referencia `.env.example` (el archivo `.env` está en `.gitignore` y nunca debe subirse a GitHub):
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
- `GET /api/health` — Verifica que la API de VetCare esté activa.
- `GET /api/categories` — Lista categorías ordenadas alfabéticamente para el formulario y el filtro.
- `GET /api/suppliers` — Lista proveedores ordenados alfabéticamente para el formulario de productos.

### CRUD de productos (`vetcare.products`)
- `GET /api/products` — Lista productos con `JOIN` a `categories` y `suppliers`. Soporta búsqueda por nombre o SKU (`?search=texto`) y filtro por categoría (`?category_id=id`).
- `GET /api/products/:id` — Obtiene el detalle de un producto por ID (`404` si no existe).
- `POST /api/products` — Crea un producto validando campos obligatorios, `sale_price > 0`, `stock >= 0` entero y `sku` único (`201 Created`, `400 Bad Request` o `409 Conflict`).
- `PUT /api/products/:id` — Actualiza un producto existente con las mismas validaciones (`200 OK`, `400`, `404` o `409`).
- `DELETE /api/products/:id` — Elimina un producto (`409 Conflict` si tiene ventas registradas en `sale_items`).

### Manejo de errores de PostgreSQL
| Código PostgreSQL | Estado HTTP | Motivo |
| :--- | :--- | :--- |
| `23505` (`UNIQUE`) | `409 Conflict` | Ya existe un producto con ese SKU. |
| `23503` (`FOREIGN KEY` en `sale_items`) | `409 Conflict` | No se puede eliminar un producto con ventas registradas. |
| `23503` (`FOREIGN KEY`) | `400 Bad Request` | La categoría o el proveedor seleccionado no existe. |
| `23514` (`CHECK`) | `400 Bad Request` | El precio o el stock no cumplen las reglas permitidas. |
| `22P02` / `23502` | `400 Bad Request` | Identificador inválido o campos obligatorios faltantes. |

### Reportes de negocio (`sql/reportes.sql`)
1. `GET /api/reports/productos-vendidos` — **JOIN de 5 tablas:** historial de productos vendidos con cliente y categoría (`sales`, `clients`, `sale_items`, `products`, `categories`).
2. `GET /api/reports/sin-ventas` — **LEFT JOIN + `IS NULL`:** productos del catálogo que nunca se han vendido.
3. `GET /api/reports/ventas-categoria` — **Agregación + `GROUP BY`:** cantidad de ventas, unidades vendidas y total facturado por categoría.
4. `GET /api/reports/proveedores-destacados` — **GROUP BY + `HAVING`:** proveedores que surten más de 5 productos distintos y su stock acumulado.

## Consultas SQL documentadas

- `sql/crud.sql` — Las 5 consultas parametrizadas del CRUD sobre `vetcare.products`.
- `sql/reportes.sql` — Las 4 consultas de reportes con su pregunta de negocio comentada (sin subconsultas).

## Capturas de pantalla

### Listado, búsqueda y filtros de productos
<img width="1600" height="850" alt="image" src="https://github.com/user-attachments/assets/9b511766-9885-43be-8c49-f7b765b8115a" />

### Formulario crear / editar producto
<img width="1600" height="850" alt="image" src="https://github.com/user-attachments/assets/1a182d17-fe36-414f-a9f9-c1483bd9b2ea" />


### Manejo de errores controlados
<img width="1600" height="850" alt="image" src="https://github.com/user-attachments/assets/ca378e22-20a6-493b-96ff-8296307cdbb6" />
<img width="1600" height="850" alt="image" src="https://github.com/user-attachments/assets/80db9e5a-0dd8-428d-98e7-e781a08c66b4" />
<img width="1600" height="850" alt="image" src="https://github.com/user-attachments/assets/33c83365-430d-424d-b478-fdc56ae64931" />
<img width="1600" height="850" alt="image" src="https://github.com/user-attachments/assets/c4a19741-5c57-4350-8ce7-a2e17556f87e" />
<img width="1600" height="850" alt="image" src="https://github.com/user-attachments/assets/e09fdc03-4850-443f-922a-80b3e6c9b375" />
<img width="1600" height="850" alt="image" src="https://github.com/user-attachments/assets/c3617cd3-c058-41e1-861d-8139f506faf1" />
<img width="1600" height="850" alt="image" src="https://github.com/user-attachments/assets/09d08d9e-6a60-4c8c-9fa6-69fecf33070a" />

### Página de reportes
<img width="1600" height="850" alt="image" src="https://github.com/user-attachments/assets/0d1be0ea-fbd3-46f1-b349-f51b339312a9" />
<img width="1600" height="850" alt="image" src="https://github.com/user-attachments/assets/d88643a3-113b-4b6f-895a-a8c0cde406c1" />

### Pruebas QA en Thunder Client
<img width="722" height="946" alt="Captura de pantalla 2026-12-02 194935" src="https://github.com/user-attachments/assets/781e0a50-44fc-4ec9-860b-2e5a83930214" />
<img width="729" height="954" alt="Captura de pantalla 2026-12-02 194957" src="https://github.com/user-attachments/assets/a53fda54-266c-4aca-b7f8-230fcece40d7" />
<img width="725" height="943" alt="Captura de pantalla 2026-12-02 195018" src="https://github.com/user-attachments/assets/3bdd7844-282c-415f-9c29-90c0acde82d2" />
<img width="724" height="954" alt="Captura de pantalla 2026-12-02 195913" src="https://github.com/user-attachments/assets/6a35fdcf-d0d1-4424-93fe-89bc5840f26d" />
<img width="717" height="819" alt="Captura de pantalla 2026-12-02 201546" src="https://github.com/user-attachments/assets/7d8d5178-4e54-42f9-8494-4bee16807851" />
<img width="732" height="846" alt="Captura de pantalla 2026-12-02 201649" src="https://github.com/user-attachments/assets/3a6400b1-5781-4911-988f-f38b88918832" />
<img width="738" height="895" alt="Captura de pantalla 2026-12-02 201738" src="https://github.com/user-attachments/assets/9b65cd8a-29c2-4b0f-82e0-389ae6d634a2" />
<img width="728" height="942" alt="Captura de pantalla 2026-12-02 213052" src="https://github.com/user-attachments/assets/19df65ff-548f-44fe-afb9-fd2a76ee8621" />
<img width="721" height="972" alt="Captura de pantalla 2026-12-02 213133" src="https://github.com/user-attachments/assets/d4dd5504-7f05-4b7b-a5aa-a49c5e8bf3aa" />
<img width="732" height="936" alt="Captura de pantalla 2026-12-02 213153" src="https://github.com/user-attachments/assets/75f8f6e8-82f5-4106-9bcb-83f1ff605404" />










