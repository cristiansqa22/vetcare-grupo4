// ===== Pantalla del CRUD de productos =====
const $ = (s) => document.querySelector(s);
let editandoId = null;
let temporizador = null;

// ---------- Listado: GET /api/products ----------
async function cargarProductos() {
  const q = $('#buscar').value.trim();
  const categoria = $('#filtro-categoria').value;
  const body = $('#tabla-body');
  try {
    const productos = await api.listarProductos(q, categoria);
    body.replaceChildren();
    if (productos.length === 0) {
      body.append(el('tr', {}, el('td', { class: 'vacio', colspan: '8',
        text: 'No hay productos que coincidan. Cambia la búsqueda o crea uno nuevo.' })));
    } else {
      productos.forEach(p => body.append(filaProducto(p)));
    }
    $('#resumen').textContent = `${productos.length} producto${productos.length === 1 ? '' : 's'}`;
  } catch (e) {
    $('#resumen').textContent = '';
    body.replaceChildren(el('tr', {}, el('td', { class: 'vacio', colspan: '8', text: e.message })));
    mostrarToast(e.message, 'error');
  }
}

function filaProducto(p) {
  const stock = Number(p.stock);
  return el('tr', {},
    el('td', { text: p.sku }),
    el('td', { text: p.name }),
    el('td', { text: p.category_name }),
    el('td', { text: p.supplier_name }),
    el('td', { class: 'num', text: pesos(p.sale_price) }),
    el('td', { class: 'num' }, stock <= 5 ? el('span', { class: 'stock-bajo', text: stock }) : String(stock)),
    el('td', {}, el('span', { class: `badge ${p.is_active ? 'activo' : 'inactivo'}`, text: p.is_active ? 'Activo' : 'Inactivo' })),
    el('td', { class: 'acciones' },
      el('button', { class: 'small', type: 'button', onclick: () => abrirEditar(p.id) }, 'Editar'),
      el('button', { class: 'small danger', type: 'button', onclick: () => eliminar(p) }, 'Eliminar')
    )
  );
}

// ---------- Listas desplegables: GET /api/categories y /api/suppliers ----------
function llenarSelect(select, items, textoVacio) {
  select.replaceChildren(el('option', { value: '', text: textoVacio }));
  items.forEach(i => select.append(el('option', { value: i.id, text: i.name })));
}

async function cargarListas() {
  try {
    const [cats, provs] = await Promise.all([api.categorias(), api.proveedores()]);
    llenarSelect($('#filtro-categoria'), cats, 'Todas las categorías');
    llenarSelect($('#f-category'), cats, 'Selecciona una categoría');
    llenarSelect($('#f-supplier'), provs, 'Selecciona un proveedor');
  } catch (e) {
    mostrarToast('No se pudieron cargar categorías y proveedores: ' + e.message, 'error');
  }
}

// ---------- Formulario ----------
function mostrarErrorForm(msg) {
  const caja = $('#form-error');
  caja.textContent = msg || '';
  caja.classList.toggle('oculto', !msg);
}

function abrirNuevo() {
  editandoId = null;
  $('#form').reset();
  $('#f-active').checked = true;
  $('#f-stock').value = 0;
  $('#dialogo-titulo').textContent = 'Nuevo producto';
  mostrarErrorForm('');
  $('#dialogo').showModal();
}

// Precarga con GET /api/products/:id
async function abrirEditar(id) {
  try {
    const p = await api.obtenerProducto(id);
    editandoId = id;
    $('#f-sku').value = p.sku;
    $('#f-name').value = p.name;
    $('#f-category').value = p.category_id;
    $('#f-supplier').value = p.supplier_id;
    $('#f-price').value = Number(p.sale_price);
    $('#f-stock').value = p.stock;
    $('#f-active').checked = p.is_active;
    $('#dialogo-titulo').textContent = 'Editar producto';
    mostrarErrorForm('');
    $('#dialogo').showModal();
  } catch (e) {
    mostrarToast(e.message, 'error');
  }
}

// Misma validación que el backend (reto del grupo: precio y stock)
function validarFormulario(d) {
  if (!d.sku || !d.name) return 'El SKU y el nombre del producto son obligatorios';
  if (!d.category_id || !d.supplier_id) return 'Debes seleccionar una categoría y un proveedor';
  if (!(Number(d.sale_price) > 0)) return 'El precio de venta debe ser mayor que 0';
  if (d.stock === '' || !Number.isInteger(Number(d.stock)) || Number(d.stock) < 0) return 'El stock debe ser un número entero mayor o igual a 0';
  return null;
}

async function guardar(evento) {
  evento.preventDefault();
  const datos = {
    sku: $('#f-sku').value.trim(),
    name: $('#f-name').value.trim(),
    category_id: Number($('#f-category').value) || '',
    supplier_id: Number($('#f-supplier').value) || '',
    sale_price: $('#f-price').value,
    stock: $('#f-stock').value === '' ? '' : Number($('#f-stock').value),
    is_active: $('#f-active').checked
  };
  const error = validarFormulario(datos);
  if (error) return mostrarErrorForm(error);

  const boton = $('#btn-guardar');
  boton.disabled = true;
  try {
    if (editandoId) {
      await api.editarProducto(editandoId, datos);   // PUT
      mostrarToast('Producto actualizado');
    } else {
      await api.crearProducto(datos);                // POST
      mostrarToast('Producto creado');
    }
    $('#dialogo').close();
    await cargarProductos();
  } catch (e) {
    mostrarErrorForm(e.message);                     // mensaje que envía el backend
  } finally {
    boton.disabled = false;
  }
}

// ---------- Eliminar: DELETE /api/products/:id ----------
async function eliminar(p) {
  if (!confirm(`¿Eliminar "${p.name}"? Esta acción no se puede deshacer.`)) return;
  try {
    await api.eliminarProducto(p.id);
    mostrarToast('Producto eliminado');
    await cargarProductos();
  } catch (e) {
    mostrarToast(e.message, 'error');   // ej.: "el producto tiene ventas registradas"
  }
}

// ---------- Eventos ----------
$('#btn-nuevo').addEventListener('click', abrirNuevo);
$('#btn-cancelar').addEventListener('click', () => $('#dialogo').close());
$('#form').addEventListener('submit', guardar);
$('#filtro-categoria').addEventListener('change', cargarProductos);
$('#buscar').addEventListener('input', () => {
  clearTimeout(temporizador);
  temporizador = setTimeout(cargarProductos, 300);
});

cargarListas();
cargarProductos();
