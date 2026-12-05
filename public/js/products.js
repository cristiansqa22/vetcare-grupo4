// ===== Pantalla del CRUD de productos =====
const PAGE_SIZE = 10;            // productos por página
let editingProductId = null;
let searchTimer = null;
let allProducts = [];            // resultado completo de GET /api/products
let currentPage = 1;

const getElement = (selector) => document.querySelector(selector);

// ---------- Listado: GET /api/products ----------
async function loadProductsTable() {
  const searchText = getElement('#buscar').value.trim();
  const categoryId = getElement('#filtro-categoria').value;
  try {
    const { data: products } = await api.listProducts(searchText, categoryId);
    allProducts = products;
    renderProductsPage();
  } catch (apiError) {
    allProducts = [];
    getElement('#resumen').textContent = '';
    getElement('#paginacion').replaceChildren();
    getElement('#tabla-body').replaceChildren(buildElement('tr', {},
      buildElement('td', { class: 'vacio', colspan: '8', text: apiError.message })));
    showAlert(apiError.message, alertTypeForStatus(apiError.httpStatus));
  }
}

// Dibuja solo los productos de la página actual
function renderProductsPage() {
  const tableBody = getElement('#tabla-body');
  const totalProducts = allProducts.length;
  const totalPages = Math.max(1, Math.ceil(totalProducts / PAGE_SIZE));
  currentPage = Math.min(Math.max(currentPage, 1), totalPages);

  tableBody.replaceChildren();
  if (totalProducts === 0) {
    tableBody.append(buildElement('tr', {}, buildElement('td', { class: 'vacio', colspan: '8',
      text: 'No hay productos que coincidan. Cambia la búsqueda o crea uno nuevo.' })));
    getElement('#resumen').textContent = '0 productos';
    getElement('#paginacion').replaceChildren();
    return;
  }

  const firstIndex = (currentPage - 1) * PAGE_SIZE;
  const pageProducts = allProducts.slice(firstIndex, firstIndex + PAGE_SIZE);
  pageProducts.forEach(product => tableBody.append(buildProductRow(product)));

  getElement('#resumen').textContent =
    `Mostrando ${firstIndex + 1}–${firstIndex + pageProducts.length} de ${totalProducts} producto${totalProducts === 1 ? '' : 's'}`;
  renderPagination(totalPages);
}

function buildProductRow(product) {
  const stock = Number(product.stock);
  return buildElement('tr', {},
    buildElement('td', { text: product.sku }),
    buildElement('td', { text: product.name }),
    buildElement('td', { text: product.category_name }),
    buildElement('td', { text: product.supplier_name }),
    buildElement('td', { class: 'num', text: formatCurrency(product.sale_price) }),
    buildElement('td', { class: 'num' }, stock <= 5 ? buildElement('span', { class: 'stock-bajo', text: stock }) : String(stock)),
    buildElement('td', {}, buildElement('span', { class: `badge ${product.is_active ? 'activo' : 'inactivo'}`, text: product.is_active ? 'Activo' : 'Inactivo' })),
    buildElement('td', { class: 'acciones' },
      buildElement('button', { class: 'small', type: 'button', onclick: () => openEditProductForm(product.id) }, 'Editar'),
      buildElement('button', { class: 'small danger', type: 'button', onclick: () => deleteProduct(product) }, 'Eliminar')
    )
  );
}

// ---------- Paginación (en el navegador, sobre el resultado de la API) ----------
// Devuelve p. ej. [1, '…', 4, 5, 6, '…', 12]
function getPageNumbers(totalPages, activePage) {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (unused, index) => index + 1);
  const visiblePages = new Set([1, totalPages, activePage - 1, activePage, activePage + 1]);
  const sortedPages = [...visiblePages].filter(page => page >= 1 && page <= totalPages).sort((firstPage, secondPage) => firstPage - secondPage);
  const pageItems = [];
  sortedPages.forEach((page, index) => {
    if (index > 0 && page - sortedPages[index - 1] > 1) pageItems.push('…');
    pageItems.push(page);
  });
  return pageItems;
}

function goToPage(pageNumber) {
  currentPage = pageNumber;
  renderProductsPage();
  const activeButton = getElement('#paginacion [aria-current="page"]');
  if (activeButton) activeButton.focus();
}

function renderPagination(totalPages) {
  const navigation = getElement('#paginacion');
  navigation.replaceChildren();
  if (totalPages <= 1) return;

  const previousButton = buildElement('button', {
    class: 'page-btn', type: 'button', 'aria-label': 'Página anterior',
    onclick: () => goToPage(currentPage - 1), text: '← Anterior'
  });
  previousButton.disabled = currentPage === 1;
  navigation.append(previousButton);

  getPageNumbers(totalPages, currentPage).forEach(pageItem => {
    if (pageItem === '…') {
      navigation.append(buildElement('span', { class: 'page-gap', 'aria-hidden': 'true', text: '…' }));
      return;
    }
    const isActive = pageItem === currentPage;
    const pageButton = buildElement('button', {
      class: 'page-btn', type: 'button', 'aria-label': `Página ${pageItem}`,
      onclick: () => goToPage(pageItem), text: String(pageItem)
    });
    if (isActive) pageButton.setAttribute('aria-current', 'page');
    navigation.append(pageButton);
  });

  const nextButton = buildElement('button', {
    class: 'page-btn', type: 'button', 'aria-label': 'Página siguiente',
    onclick: () => goToPage(currentPage + 1), text: 'Siguiente →'
  });
  nextButton.disabled = currentPage === totalPages;
  navigation.append(nextButton);
}

// ---------- Listas desplegables: GET /api/categories y /api/suppliers ----------
function fillSelect(selectElement, items, emptyLabel) {
  selectElement.replaceChildren(buildElement('option', { value: '', text: emptyLabel }));
  items.forEach(item => selectElement.append(buildElement('option', { value: item.id, text: item.name })));
}

async function loadSelectLists() {
  try {
    const [categoriesResult, suppliersResult] = await Promise.all([api.listCategories(), api.listSuppliers()]);
    fillSelect(getElement('#filtro-categoria'), categoriesResult.data, 'Todas las categorías');
    fillSelect(getElement('#f-category'), categoriesResult.data, 'Selecciona una categoría');
    fillSelect(getElement('#f-supplier'), suppliersResult.data, 'Selecciona un proveedor');
  } catch (apiError) {
    showAlert('No se pudieron cargar categorías y proveedores. ' + apiError.message, alertTypeForStatus(apiError.httpStatus));
  }
}

// ---------- Formulario ----------
function showFormError(message, alertType = 'danger') {
  const errorBox = getElement('#form-error');
  errorBox.textContent = message || '';
  errorBox.classList.toggle('oculto', !message);
  errorBox.classList.toggle('warning', alertType === 'warning');
}

function openNewProductForm() {
  editingProductId = null;
  getElement('#form').reset();
  getElement('#f-active').checked = true;
  getElement('#f-stock').value = 0;
  getElement('#dialogo-titulo').textContent = 'Nuevo producto';
  showFormError('');
  getElement('#dialogo').showModal();
}

// Precarga con GET /api/products/:id
async function openEditProductForm(productId) {
  try {
    const { data: product } = await api.getProduct(productId);
    editingProductId = productId;
    getElement('#f-sku').value = product.sku;
    getElement('#f-name').value = product.name;
    getElement('#f-category').value = product.category_id;
    getElement('#f-supplier').value = product.supplier_id;
    getElement('#f-price').value = Number(product.sale_price);
    getElement('#f-stock').value = product.stock;
    getElement('#f-active').checked = product.is_active;
    getElement('#dialogo-titulo').textContent = 'Editar producto';
    showFormError('');
    getElement('#dialogo').showModal();
  } catch (apiError) {
    showAlert(apiError.message, alertTypeForStatus(apiError.httpStatus));
  }
}

// Misma validación que el backend (reto del grupo: precio y stock)
function validateProductForm(productPayload) {
  if (!productPayload.sku || !productPayload.name) return 'El SKU y el nombre del producto son obligatorios';
  if (!productPayload.category_id || !productPayload.supplier_id) return 'Debes seleccionar una categoría y un proveedor';
  if (!(Number(productPayload.sale_price) > 0)) return 'El precio de venta debe ser mayor que 0';
  if (productPayload.stock === '' || !Number.isInteger(Number(productPayload.stock)) || Number(productPayload.stock) < 0) {
    return 'El stock debe ser un número entero mayor o igual a 0';
  }
  return null;
}

async function saveProduct(submitEvent) {
  submitEvent.preventDefault();
  const productPayload = {
    sku: getElement('#f-sku').value.trim(),
    name: getElement('#f-name').value.trim(),
    category_id: Number(getElement('#f-category').value) || '',
    supplier_id: Number(getElement('#f-supplier').value) || '',
    sale_price: getElement('#f-price').value,
    stock: getElement('#f-stock').value === '' ? '' : Number(getElement('#f-stock').value),
    is_active: getElement('#f-active').checked
  };
  const validationError = validateProductForm(productPayload);
  if (validationError) return showFormError(validationError, 'warning');

  const isEditing = editingProductId !== null;
  const saveButton = getElement('#btn-guardar');
  saveButton.disabled = true;
  try {
    const { httpStatus } = isEditing
      ? await api.updateProduct(editingProductId, productPayload)   // PUT  -> 200
      : await api.createProduct(productPayload);                    // POST -> 201
    showAlert(`${isEditing ? 'Producto actualizado' : 'Producto creado'} (HTTP ${httpStatus})`, 'success');
    getElement('#dialogo').close();
    await loadProductsTable();
  } catch (apiError) {
    showFormError(apiError.message, alertTypeForStatus(apiError.httpStatus));   // mensaje del backend + código HTTP
  } finally {
    saveButton.disabled = false;
  }
}

// ---------- Eliminar: DELETE /api/products/:id ----------
async function deleteProduct(product) {
  if (!confirm(`¿Eliminar "${product.name}"? Esta acción no se puede deshacer.`)) return;
  try {
    const { httpStatus } = await api.deleteProduct(product.id);
    showAlert(`Producto eliminado (HTTP ${httpStatus})`, 'success');
    await loadProductsTable();
  } catch (apiError) {
    const tip = apiError.httpStatus === 409
      ? ' Si ya no lo vendes, edítalo y desmarca "Producto activo" para sacarlo del catálogo sin borrarlo.'
      : '';
    showAlert(apiError.message + tip, alertTypeForStatus(apiError.httpStatus));   // ej.: 409 "tiene ventas registradas"
  }
}

// ---------- Eventos ----------
getElement('#btn-nuevo').addEventListener('click', openNewProductForm);
getElement('#btn-cancelar').addEventListener('click', () => getElement('#dialogo').close());
getElement('#form').addEventListener('submit', saveProduct);
getElement('#filtro-categoria').addEventListener('change', () => {
  currentPage = 1;                       // un filtro nuevo vuelve a la página 1
  loadProductsTable();
});
getElement('#buscar').addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    currentPage = 1;                     // una búsqueda nueva vuelve a la página 1
    loadProductsTable();
  }, 300);
});

loadSelectLists();
loadProductsTable();
