// ===== Página de reportes: cada tarjeta llama a una ruta de /api/reports =====
const REPORTS = [
  { route: 'productos-vendidos',     title: 'Productos vendidos',
    question: '¿Qué productos se han vendido, a qué cliente y de qué categoría?' },
  { route: 'sin-ventas',             title: 'Productos sin ventas',
    question: '¿Qué productos del catálogo nunca se han vendido?' },
  { route: 'ventas-categoria',       title: 'Ventas por categoría',
    question: '¿Cuántas unidades se vendieron y cuánto se facturó por categoría?' },
  { route: 'proveedores-destacados', title: 'Proveedores destacados',
    question: '¿Qué proveedores surten más de 5 productos distintos y cuánto stock acumulan?' }
];

// Columnas que no deben formatearse como número
const NO_FORMAT_COLUMNS = /^(id|venta|sku)$/i;
// precio_*, unit_price, total_facturado = dinero. stock_total es una cantidad, no dinero.
const MONEY_COLUMNS = /precio|price|facturado/i;
const DATE_COLUMNS = /fecha|_at$/i;

// Títulos de columna para nombres de campo en inglés
const COLUMN_LABELS = {
  sold_at: 'Fecha de venta',
  quantity: 'Cantidad',
  unit_price: 'Precio unitario',
  name: 'Nombre'
};

function buildColumnLabel(columnName) {
  if (COLUMN_LABELS[columnName]) return COLUMN_LABELS[columnName];
  const text = columnName.replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const isNumericValue = (columnName, value) =>
  !NO_FORMAT_COLUMNS.test(columnName) && value !== '' && value != null && !isNaN(Number(value));

function formatCell(columnName, value) {
  if (value === null || value === undefined) return '—';
  if (NO_FORMAT_COLUMNS.test(columnName)) return String(value);
  if (DATE_COLUMNS.test(columnName)) {
    const date = new Date(value);
    return isNaN(date) ? String(value) : date.toLocaleDateString('es-CO');
  }
  if (isNumericValue(columnName, value)) {
    return MONEY_COLUMNS.test(columnName) ? formatCurrency(value) : Number(value).toLocaleString('es-CO');
  }
  return String(value);
}

// El backend puede devolver un arreglo directo o un objeto que lo contiene
function extractRows(responseData) {
  if (Array.isArray(responseData)) return responseData;
  if (responseData && typeof responseData === 'object') {
    const rowsArray = Object.values(responseData).find(Array.isArray);
    if (rowsArray) return rowsArray;
  }
  return [];
}

function buildReportTable(rows) {
  const columnNames = Object.keys(rows[0]);
  return buildElement('div', { class: 'table-wrap' },
    buildElement('table', {},
      buildElement('thead', {}, buildElement('tr', {},
        columnNames.map(columnName => buildElement('th', {
          class: isNumericValue(columnName, rows[0][columnName]) ? 'num' : '',
          text: buildColumnLabel(columnName)
        })))),
      buildElement('tbody', {}, rows.map(row => buildElement('tr', {},
        columnNames.map(columnName => buildElement('td', {
          class: isNumericValue(columnName, row[columnName]) ? 'num' : '',
          text: formatCell(columnName, row[columnName])
        })))))
    )
  );
}

async function loadReport(report, container) {
  container.append(buildElement('p', { class: 'estado', text: 'Cargando…' }));
  try {
    const { data } = await api.getReport(report.route);
    const rows = extractRows(data);
    container.replaceChildren(
      rows.length
        ? buildReportTable(rows)
        : buildElement('p', { class: 'estado', text: 'Este reporte no tiene resultados.' })
    );
    container.dataset.total = rows.length;
  } catch (apiError) {
    container.replaceChildren(buildElement('p', { class: 'estado error', role: 'alert', text: apiError.message }));
  }
}

const reportsRoot = document.getElementById('reportes');
REPORTS.forEach(report => {
  const reportBody = buildElement('div');
  reportsRoot.append(buildElement('section', { class: 'reporte' },
    buildElement('header', {}, buildElement('h2', { text: report.title }), buildElement('p', { text: report.question })),
    reportBody
  ));
  loadReport(report, reportBody);
});
