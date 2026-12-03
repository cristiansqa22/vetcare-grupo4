// ===== Configuración y utilidades compartidas =====
// Si la página se abre desde el servidor (puerto 3000) usa rutas relativas.
// Si se abre desde otro lugar (Live Server, doble clic), apunta a localhost:3000.
const BASE_URL = location.port === '3000' ? '' : 'http://localhost:3000';

async function request(ruta, opciones = {}) {
  let res;
  try {
    res = await fetch(BASE_URL + ruta, {
      headers: { 'Content-Type': 'application/json' },
      ...opciones
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor. ¿Está corriendo "node index.js"?');
  }
  let datos = null;
  try { datos = await res.json(); } catch { /* respuesta sin cuerpo */ }
  if (!res.ok) {
    throw new Error((datos && datos.error) || `Error ${res.status} del servidor`);
  }
  return datos;
}

// Cada función = una ruta del backend 
const api = {
  listarProductos: (q = '', categoryId = '') => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (categoryId) params.set('category_id', categoryId);
    const qs = params.toString();
    return request('/api/products' + (qs ? '?' + qs : ''));           // GET /api/products
  },
  obtenerProducto: (id) => request(`/api/products/${id}`),            // GET /api/products/:id
  crearProducto: (datos) =>
    request('/api/products', { method: 'POST', body: JSON.stringify(datos) }),          // POST
  editarProducto: (id, datos) =>
    request(`/api/products/${id}`, { method: 'PUT', body: JSON.stringify(datos) }),     // PUT
  eliminarProducto: (id) =>
    request(`/api/products/${id}`, { method: 'DELETE' }),                               // DELETE
  categorias: () => request('/api/categories'),                       // GET /api/categories
  proveedores: () => request('/api/suppliers'),                       // GET /api/suppliers
  reporte: (nombre) => request(`/api/reports/${nombre}`)              // GET /api/reports/...
};

// Crea elementos del DOM sin innerHTML (evita inyectar HTML desde los datos)
function el(tag, props = {}, ...hijos) {
  const nodo = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') nodo.className = v;
    else if (k === 'text') nodo.textContent = v;
    else if (k.startsWith('on')) nodo.addEventListener(k.slice(2), v);
    else nodo.setAttribute(k, v);
  }
  hijos.flat().forEach(h => h != null && nodo.append(h));
  return nodo;
}

function mostrarToast(mensaje, tipo = 'ok') {
  const cont = document.getElementById('toasts');
  const t = el('div', { class: `toast ${tipo}`, role: tipo === 'error' ? 'alert' : 'status', text: mensaje });
  cont.append(t);
  setTimeout(() => t.remove(), 4500);
}

const pesos = (v) => '$' + Number(v).toLocaleString('es-CO', { maximumFractionDigits: 0 });
