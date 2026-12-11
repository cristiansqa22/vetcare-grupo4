// ===== Configuración y utilidades compartidas =====
// Si la página se abre desde el servidor (puerto 3000) usa rutas relativas.
// Si se abre desde otro lugar (Live Server, doble clic), apunta a localhost:3000.
const BASE_URL = (location.hostname === 'localhost' || location.hostname === '127.0.0.1') && location.port !== '3000'
  ? 'http://localhost:3000'
  : '';

// Error que conserva el código HTTP para que cada pantalla decida cómo mostrarlo
class ApiError extends Error {
  constructor(httpStatus, message) {
    super(message);
    this.httpStatus = httpStatus;
  }
}

// Mensaje claro según el código HTTP (200/201 van por el camino de éxito)
function buildErrorMessage(httpStatus, serverMessage) {
  const detail = serverMessage || 'Sin detalle del servidor';
  switch (httpStatus) {
    case 400: return `Error de validación (HTTP 400): ${detail}`;
    case 404: return `Recurso no encontrado (HTTP 404): ${detail}`;
    case 409: return `Conflicto de integridad (HTTP 409): ${detail}`;
    default:  return `Error del servidor (HTTP ${httpStatus}): ${detail}`;
  }
}

// 400 y 404 = aviso (el usuario puede corregir). 409, 500 y red caída = error.
function alertTypeForStatus(httpStatus) {
  return httpStatus === 400 || httpStatus === 404 ? 'warning' : 'danger';
}

// Todas las llamadas al backend pasan por aquí: valida httpResponse.ok y httpResponse.status
async function requestApi(route, requestOptions = {}) {
  let httpResponse;
  try {
    httpResponse = await fetch(BASE_URL + route, {
      cache: 'no-store', // siempre datos frescos: evita respuestas 304 del caché del navegador
      headers: { 'Content-Type': 'application/json' },
      ...requestOptions
    });
  } catch (networkError) {
    throw new ApiError(0, 'Error de conexión con el servidor Express. ¿Está corriendo "node index.js"?');
  }

  let responseData = null;
  try {
    responseData = await httpResponse.json();
  } catch (parseError) {
    // respuesta sin cuerpo JSON
  }

  if (!httpResponse.ok) {
    throw new ApiError(httpResponse.status, buildErrorMessage(httpResponse.status, responseData && responseData.error));
  }
  return { httpStatus: httpResponse.status, data: responseData };
}

// Cada función = una ruta del backend
const api = {
  listProducts: (searchText = '', categoryId = '') => {
    const queryParams = new URLSearchParams();
    if (searchText) queryParams.set('search', searchText);
    if (categoryId) queryParams.set('category_id', categoryId);
    const queryString = queryParams.toString();
    return requestApi('/api/products' + (queryString ? '?' + queryString : ''));   // GET /api/products
  },
  getProduct: (productId) => requestApi(`/api/products/${productId}`),              // GET /api/products/:id
  createProduct: (productPayload) =>
    requestApi('/api/products', { method: 'POST', body: JSON.stringify(productPayload) }),          // POST
  updateProduct: (productId, productPayload) =>
    requestApi(`/api/products/${productId}`, { method: 'PUT', body: JSON.stringify(productPayload) }), // PUT
  deleteProduct: (productId) =>
    requestApi(`/api/products/${productId}`, { method: 'DELETE' }),                                 // DELETE
  listCategories: () => requestApi('/api/categories'),                              // GET /api/categories
  listSuppliers: () => requestApi('/api/suppliers'),                                // GET /api/suppliers
  getReport: (reportName) => requestApi(`/api/reports/${reportName}`)               // GET /api/reports/...
};

// Crea elementos del DOM sin innerHTML (evita inyectar HTML desde los datos)
function buildElement(tagName, properties = {}, ...children) {
  const element = document.createElement(tagName);
  for (const [propertyName, propertyValue] of Object.entries(properties)) {
    if (propertyName === 'class') element.className = propertyValue;
    else if (propertyName === 'text') element.textContent = propertyValue;
    else if (propertyName.startsWith('on')) element.addEventListener(propertyName.slice(2), propertyValue);
    else element.setAttribute(propertyName, propertyValue);
  }
  children.flat().forEach(child => child != null && element.append(child));
  return element;
}

// alertType: 'success' | 'warning' | 'danger'
function showAlert(message, alertType = 'success') {
  const container = document.getElementById('toasts');
  const durationMs = alertType === 'success' ? 4500 : 7000;
  const alertBox = buildElement('div', {
    class: `toast ${alertType}`,
    role: alertType === 'success' ? 'status' : 'alert',
    text: message
  });
  container.append(alertBox);
  setTimeout(() => alertBox.remove(), durationMs);
}

const formatCurrency = (amount) => '$' + Number(amount).toLocaleString('es-CO', { maximumFractionDigits: 0 });
