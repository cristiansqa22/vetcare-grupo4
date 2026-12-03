// ===== Página de reportes: cada tarjeta llama a una ruta de /api/reports =====
const REPORTES = [
  { ruta: 'productos-vendidos',     titulo: 'Productos vendidos',
    pregunta: '¿Qué productos se han vendido, a qué cliente y de qué categoría?' },
  { ruta: 'sin-ventas',             titulo: 'Productos sin ventas',
    pregunta: '¿Qué productos del catálogo nunca se han vendido?' },
  { ruta: 'ventas-categoria',       titulo: 'Ventas por categoría',
    pregunta: '¿Cuántas unidades se vendieron y cuánto se facturó por categoría?' },
  { ruta: 'proveedores-destacados', titulo: 'Proveedores destacados',
    pregunta: '¿Qué proveedores surten más de 5 productos distintos y cuánto stock acumulan?' }
];

// Columnas que no deben formatearse como número
const SIN_FORMATO = /^(id|venta|sku)$/i;
// precio_*, total_facturado = dinero. stock_total es una cantidad, no dinero.
const ES_DINERO = /precio|facturado/i;
const ES_FECHA = /fecha/i;

function etiqueta(clave) {
  const t = clave.replace(/_/g, ' ');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function formatear(clave, valor) {
  if (valor === null || valor === undefined) return '—';
  if (SIN_FORMATO.test(clave)) return String(valor);
  if (ES_FECHA.test(clave)) {
    const f = new Date(valor);
    return isNaN(f) ? String(valor) : f.toLocaleDateString('es-CO');
  }
  if (valor !== '' && !isNaN(Number(valor))) {
    return ES_DINERO.test(clave) ? pesos(valor) : Number(valor).toLocaleString('es-CO');
  }
  return String(valor);
}

const esNumero = (clave, valor) => !SIN_FORMATO.test(clave) && valor !== '' && valor != null && !isNaN(Number(valor));

// El backend puede devolver un arreglo directo o un objeto que lo contiene
function extraerFilas(datos) {
  if (Array.isArray(datos)) return datos;
  if (datos && typeof datos === 'object') {
    const arreglo = Object.values(datos).find(Array.isArray);
    if (arreglo) return arreglo;
  }
  return [];
}

function tablaDe(filas) {
  const columnas = Object.keys(filas[0]);
  return el('div', { class: 'table-wrap' },
    el('table', {},
      el('thead', {}, el('tr', {},
        columnas.map(c => el('th', { class: esNumero(c, filas[0][c]) ? 'num' : '', text: etiqueta(c) })))),
      el('tbody', {}, filas.map(f => el('tr', {},
        columnas.map(c => el('td', { class: esNumero(c, f[c]) ? 'num' : '', text: formatear(c, f[c]) })))))
    )
  );
}

async function cargarReporte(def, contenedor) {
  contenedor.append(el('p', { class: 'estado', text: 'Cargando…' }));
  try {
    const filas = extraerFilas(await api.reporte(def.ruta));
    contenedor.replaceChildren(
      filas.length
        ? tablaDe(filas)
        : el('p', { class: 'estado', text: 'Este reporte no tiene resultados.' })
    );
    contenedor.dataset.total = filas.length;
  } catch (e) {
    contenedor.replaceChildren(el('p', { class: 'estado error', role: 'alert', text: e.message }));
  }
}

const raiz = document.getElementById('reportes');
REPORTES.forEach(def => {
  const cuerpo = el('div');
  raiz.append(el('section', { class: 'reporte' },
    el('header', {}, el('h2', { text: def.titulo }), el('p', { text: def.pregunta })),
    cuerpo
  ));
  cargarReporte(def, cuerpo);
});
