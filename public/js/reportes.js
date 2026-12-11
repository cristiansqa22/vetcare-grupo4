// Panel de reportes VetCare. Los indicadores y visualizaciones se calculan
// exclusivamente con los datos entregados por los cuatro endpoints existentes.
const REPORTS = [
  { route: 'productos-vendidos', title: 'Productos vendidos',
    question: 'Historial de productos vendidos, clientes y categorías.', icon: '▤',
    empty: 'No hay ventas que coincidan con los filtros.' },
  { route: 'sin-ventas', title: 'Productos sin ventas',
    question: 'Productos del catálogo que todavía no registran ventas.', icon: '◇',
    empty: 'No hay productos sin ventas que coincidan con los filtros.' },
  { route: 'ventas-categoria', title: 'Ventas por categoría',
    question: 'Unidades vendidas y facturación agrupadas por categoría.', icon: '▥',
    empty: 'No hay resultados para los filtros seleccionados.' },
  { route: 'proveedores-destacados', title: 'Proveedores destacados',
    question: 'Proveedores con más de cinco productos y su stock acumulado.', icon: '♧',
    empty: 'No hay proveedores que coincidan con los filtros.' }
];

const NO_FORMAT_COLUMNS = /^(id|venta|sku)$/i;
const MONEY_COLUMNS = /precio|price|facturado/i;
const DATE_COLUMNS = /fecha|_at$/i;
const COLUMN_LABELS = {
  sold_at: 'Fecha de venta', fecha_venta: 'Fecha de venta', quantity: 'Cantidad',
  unit_price: 'Precio unitario', total_facturado: 'Total facturado',
  ventas_con_categoria: 'Ventas con categoría', unidades_vendidas: 'Unidades vendidas',
  cantidad_productos: 'Cantidad de productos', stock_total: 'Stock total',
  precio_venta: 'Precio de venta'
};
const PAGE_SIZE = 8;

// Fecha local en formato AAAA-MM-DD (la que usa <input type="date">); null si el valor no es una fecha
function toLocalIsoDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function formatIsoDate(isoDate) {
  const [year, month, day] = isoDate.split('-');
  return `${Number(day)}/${Number(month)}/${year}`;
}

// Números de página con puntos suspensivos: 1 2 3 … 25 (siempre la primera, la última y las vecinas de la actual)
function getPageNumbers(totalPages, activePage) {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (unused, index) => index + 1);
  const visiblePages = new Set([1, totalPages, activePage - 1, activePage, activePage + 1]);
  const sortedPages = [...visiblePages].filter(page => page >= 1 && page <= totalPages).sort((a, b) => a - b);
  const pageItems = [];
  sortedPages.forEach((page, index) => {
    if (index > 0 && page - sortedPages[index - 1] > 1) pageItems.push('…');
    pageItems.push(page);
  });
  return pageItems;
}
const reportState = new Map();
const reportData = new Map();

function buildColumnLabel(columnName) {
  if (COLUMN_LABELS[columnName]) return COLUMN_LABELS[columnName];
  return columnName.replace(/_/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase());
}
function isNumericValue(columnName, value) {
  return !NO_FORMAT_COLUMNS.test(columnName) && value !== '' && value != null && !Number.isNaN(Number(value));
}
function formatNumber(value) { return Number(value || 0).toLocaleString('es-CO'); }
function formatCell(columnName, value) {
  if (value === null || value === undefined || value === '') return '—';
  if (NO_FORMAT_COLUMNS.test(columnName)) return String(value);
  if (DATE_COLUMNS.test(columnName)) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString('es-CO');
  }
  if (isNumericValue(columnName, value)) {
    return MONEY_COLUMNS.test(columnName) ? formatCurrency(value) : formatNumber(value);
  }
  return String(value);
}
function extractRows(data) {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object') {
    const candidate = Object.values(data).find(Array.isArray);
    if (candidate) return candidate;
  }
  return [];
}
function sum(rows, key) { return rows.reduce((total, row) => total + (Number(row[key]) || 0), 0); }
function uniqueCount(rows, key) { return new Set(rows.map(row => row[key]).filter(value => value != null)).size; }
function safeText(value) { return value == null ? '—' : String(value); }

function renderRanking(rows) {
  const root = document.getElementById('ranking-categorias');
  root.replaceChildren();
  if (!rows.length) {
    root.append(buildElement('p', { class: 'estado', text: 'Todavía no hay ventas agrupadas por categoría.' }));
    return;
  }
  const max = Math.max(...rows.map(row => Number(row.total_facturado) || 0), 1);
  rows.slice(0, 6).forEach((row, index) => {
    const amount = Number(row.total_facturado) || 0;
    const width = Math.max(0, Math.min(100, amount / max * 100));
    const item = buildElement('div', { class: 'ranking-item' },
      buildElement('div', { class: 'ranking-meta' },
        buildElement('span', { class: 'ranking-name', text: `${index + 1}. ${safeText(row.categoria)}` }),
        buildElement('strong', { text: formatCurrency(amount) })
      ),
      buildElement('div', { class: 'ranking-track', role: 'img', 'aria-label': `${safeText(row.categoria)}: ${formatCurrency(amount)}` },
        buildElement('span', { class: 'ranking-fill', style: `width:${width.toFixed(1)}%` })
      ),
      buildElement('div', { class: 'ranking-foot' },
        buildElement('span', { text: `${formatNumber(row.unidades_vendidas)} unidades` }),
        buildElement('span', { text: `${formatNumber(row.ventas_con_categoria)} ventas` })
      )
    );
    root.append(item);
  });
}

function renderInsights(sales, unsold, categories, suppliers) {
  const root = document.getElementById('hallazgos');
  root.replaceChildren();
  const topProduct = [...sales].sort((a, b) => Number(b.cantidad) - Number(a.cantidad))[0];
  const topCategory = [...categories].sort((a, b) => Number(b.total_facturado) - Number(a.total_facturado))[0];
  const topSupplier = [...suppliers].sort((a, b) => Number(b.stock_total) - Number(a.stock_total))[0];
  const insights = [];
  if (topCategory) insights.push({ type: 'good', label: 'Categoría líder', title: safeText(topCategory.categoria), detail: `${formatCurrency(topCategory.total_facturado)} facturados` });
  if (topProduct) insights.push({ type: 'info', label: 'Mayor cantidad en un registro', title: safeText(topProduct.producto), detail: `${formatNumber(topProduct.cantidad)} unidades · ${safeText(topProduct.cliente)}` });
  insights.push({ type: unsold.length ? 'warning' : 'good', label: 'Rotación del catálogo', title: `${formatNumber(unsold.length)} productos sin ventas`, detail: unsold.length ? 'Revisa su visibilidad, precio o disponibilidad.' : 'Todos los productos registran al menos una venta.' });
  if (topSupplier) insights.push({ type: 'info', label: 'Mayor stock entre destacados', title: safeText(topSupplier.proveedor), detail: `${formatNumber(topSupplier.stock_total)} unidades en inventario` });
  insights.forEach(item => root.append(buildElement('article', { class: `insight-item ${item.type}` },
    buildElement('span', { class: 'insight-dot', 'aria-hidden': 'true' }),
    buildElement('div', {}, buildElement('small', { text: item.label }), buildElement('strong', { text: item.title }), buildElement('p', { text: item.detail }))
  )));
  if (!insights.length) root.append(buildElement('p', { class: 'estado', text: 'No hay información suficiente para generar hallazgos.' }));
}

function updateKpis(sales, unsold) {
  const revenue = sum(sales, 'cantidad') && sales.reduce((total, row) => total + (Number(row.cantidad) || 0) * (Number(row.precio_unitario) || 0), 0);
  document.getElementById('kpi-facturacion').textContent = formatCurrency(revenue);
  document.getElementById('kpi-ventas').textContent = formatNumber(uniqueCount(sales, 'venta'));
  document.getElementById('kpi-unidades').textContent = formatNumber(sum(sales, 'cantidad'));
  document.getElementById('kpi-sin-ventas').textContent = formatNumber(unsold.length);
}

function makeFilterControls(report, rows, onChange) {
  const controls = buildElement('div', { class: 'table-filters' });
  const search = buildElement('input', { type: 'search', placeholder: 'Buscar en este informe…', 'aria-label': `Buscar en ${report.title}` });
  search.addEventListener('input', () => { onChange({ search: search.value }); });
  controls.append(buildElement('label', { class: 'filter-search' }, buildElement('span', { text: 'Buscar' }), search));

  const columns = rows.length ? Object.keys(rows[0]) : [];
  const categorical = columns.filter(column => {
    const values = new Set(rows.map(row => row[column]).filter(value => value != null).map(String));
    return values.size > 1 && values.size <= 25 && !DATE_COLUMNS.test(column) && !isNumericValue(column, rows[0]?.[column]);
  });
  categorical.sort((a, b) => {
    const priority = column => /categoria|proveedor/i.test(column) ? 0 : /cliente/i.test(column) ? 1 : 2;
    return priority(a) - priority(b);
  }).slice(0, 1).forEach(column => {
    const select = buildElement('select', { 'aria-label': `Filtrar por ${buildColumnLabel(column)}` });
    select.append(buildElement('option', { value: '', text: `Todas · ${buildColumnLabel(column)}` }));
    [...new Set(rows.map(row => row[column]).filter(value => value != null).map(String))].sort((a, b) => a.localeCompare(b, 'es')).forEach(value => {
      select.append(buildElement('option', { value, text: value }));
    });
    select.addEventListener('change', () => onChange({ category: select.value, categoryColumn: column }));
    controls.append(buildElement('label', { class: 'filter-select' }, buildElement('span', { text: buildColumnLabel(column) }), select));
  });
  const dateColumn = columns.find(column => DATE_COLUMNS.test(column));
  if (dateColumn) {
    // Límites: desde la primera venta registrada hasta hoy (o la última venta, si fuera posterior)
    const rowDates = rows.map(row => toLocalIsoDate(row[dateColumn])).filter(Boolean).sort();
    const todayIso = toLocalIsoDate(new Date());
    const minimumDate = rowDates[0] || '2000-01-01';
    const maximumDate = rowDates.length && rowDates[rowDates.length - 1] > todayIso ? rowDates[rowDates.length - 1] : todayIso;
    const dateLimits = { min: minimumDate, max: maximumDate };
    const from = buildElement('input', { type: 'date', 'aria-label': 'Fecha inicial', ...dateLimits });
    const to = buildElement('input', { type: 'date', 'aria-label': 'Fecha final', ...dateLimits });
    const dateErrorMessage = buildElement('p', { class: 'filter-error', role: 'alert', hidden: '' });

    // Valida el rango de fechas: dentro de límites razonables y "Desde" no posterior a "Hasta"
    function validateDateRange() {
      let message = '';
      [from.value, to.value].forEach(value => {
        if (value && (value < minimumDate || value > maximumDate)) {
          message = `La fecha debe estar entre ${formatIsoDate(minimumDate)} (primera venta) y ${formatIsoDate(maximumDate)}.`;
        }
      });
      if (!message && from.value && to.value && from.value > to.value) {
        message = 'La fecha inicial no puede ser posterior a la fecha final.';
      }
      const hasError = message !== '';
      dateErrorMessage.textContent = message;
      dateErrorMessage.hidden = !hasError;
      [from, to].forEach(input => input.toggleAttribute('aria-invalid', hasError));
      // Con error no se filtra por fecha: se avisa al usuario en vez de mostrar una tabla vacía sin explicación
      onChange({ from: from.value, to: to.value, dateColumn, dateError: hasError });
    }
    from.addEventListener('change', validateDateRange);
    to.addEventListener('change', validateDateRange);
    controls.append(buildElement('label', { class: 'filter-date' }, buildElement('span', { text: 'Desde' }), from));
    controls.append(buildElement('label', { class: 'filter-date' }, buildElement('span', { text: 'Hasta' }), to));
    controls.append(dateErrorMessage);
  }
  return controls;
}

function createReportCard(report, rows) {
  const state = { search: '', category: '', categoryColumn: '', from: '', to: '', dateError: false, page: 1, sortColumn: '', sortDirection: 'asc' };
  reportState.set(report.route, state);
  const body = buildElement('div', { class: 'report-body' });
  const card = buildElement('section', { class: 'reporte', id: `reporte-${report.route}` },
    buildElement('header', { class: 'report-card-header' },
      buildElement('div', { class: 'report-title-icon', 'aria-hidden': 'true', text: report.icon }),
      buildElement('div', { class: 'report-title-copy' }, buildElement('h3', { text: report.title }), buildElement('p', { text: report.question })),
      buildElement('span', { class: 'report-count', text: `${formatNumber(rows.length)} registros` })
    ), body
  );

  const filters = makeFilterControls(report, rows, update => {
    Object.assign(state, update);
    state.page = 1;
    renderTable();
  });
  const tableHost = buildElement('div', { class: 'report-table-host' });
  const footer = buildElement('div', { class: 'table-footer' });
  body.append(filters, tableHost, footer);

  function getFilteredRows() {
    let filtered = rows.filter(row => {
      const haystack = Object.values(row).map(value => safeText(value).toLocaleLowerCase('es')).join(' ');
      if (state.search && !haystack.includes(state.search.toLocaleLowerCase('es'))) return false;
      if (state.category && String(row[state.categoryColumn]) !== state.category) return false;
      if (state.dateColumn && !state.dateError && (state.from || state.to)) {
        const iso = toLocalIsoDate(row[state.dateColumn]);
        if (iso) {
          if (state.from && iso < state.from) return false;
          if (state.to && iso > state.to) return false;
        }
      }
      return true;
    });
    if (state.sortColumn) {
      const key = state.sortColumn;
      filtered = [...filtered].sort((a, b) => {
        const av = a[key], bv = b[key];
        const an = Number(av), bn = Number(bv);
        const result = av != null && bv != null && av !== '' && bv !== '' && !Number.isNaN(an) && !Number.isNaN(bn)
          ? an - bn : String(av ?? '').localeCompare(String(bv ?? ''), 'es', { numeric: true, sensitivity: 'base' });
        return state.sortDirection === 'asc' ? result : -result;
      });
    }
    return filtered;
  }
  function renderTable() {
    const filtered = getFilteredRows();
    const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    state.page = Math.min(state.page, pageCount);
    const start = (state.page - 1) * PAGE_SIZE;
    const visible = filtered.slice(start, start + PAGE_SIZE);
    tableHost.replaceChildren();
    if (!visible.length) {
      tableHost.append(buildElement('p', { class: 'empty-state', text: report.empty }));
    } else {
      const columns = Object.keys(rows[0]);
      const head = buildElement('thead', {}, buildElement('tr', {}, columns.map(column => {
        const active = state.sortColumn === column;
        const th = buildElement('th', { class: isNumericValue(column, rows[0][column]) ? 'num' : '' });
        const sortButton = buildElement('button', { type: 'button', class: 'sort-button', text: `${buildColumnLabel(column)}${active ? (state.sortDirection === 'asc' ? ' ↑' : ' ↓') : ' ↕'}`, 'aria-label': `Ordenar por ${buildColumnLabel(column)}` });
        sortButton.addEventListener('click', () => {
          state.sortDirection = state.sortColumn === column && state.sortDirection === 'asc' ? 'desc' : 'asc';
          state.sortColumn = column;
          renderTable();
        });
        th.append(sortButton);
        return th;
      })));
      const table = buildElement('table', { class: 'report-data-table' }, head,
        buildElement('tbody', {}, visible.map(row => buildElement('tr', {}, columns.map(column =>
          buildElement('td', { class: isNumericValue(column, row[column]) ? 'num' : '', text: formatCell(column, row[column]) })
        ))))
      );
      tableHost.append(buildElement('div', { class: 'table-wrap' }, table));
    }
    const goToReportPage = pageNumber => { state.page = pageNumber; renderTable(); };
    const previousButton = buildElement('button', { type: 'button', class: 'page-control', text: '← Anterior', onclick: () => goToReportPage(state.page - 1) });
    const nextButton = buildElement('button', { type: 'button', class: 'page-control', text: 'Siguiente →', onclick: () => goToReportPage(state.page + 1) });
    previousButton.disabled = state.page <= 1;
    nextButton.disabled = state.page >= pageCount;
    const pageNumberButtons = getPageNumbers(pageCount, state.page).map(pageItem => {
      if (pageItem === '…') return buildElement('span', { class: 'page-gap', 'aria-hidden': 'true', text: '…' });
      const isActive = pageItem === state.page;
      const pageButton = buildElement('button', {
        type: 'button', class: 'page-control page-number', 'aria-label': `Página ${pageItem}`,
        onclick: () => goToReportPage(pageItem), text: String(pageItem)
      });
      if (isActive) pageButton.setAttribute('aria-current', 'page');
      return pageButton;
    });
    footer.replaceChildren(
      buildElement('span', { class: 'table-result-count', text: filtered.length ? `Mostrando ${formatNumber(start + 1)}–${formatNumber(Math.min(start + PAGE_SIZE, filtered.length))} de ${formatNumber(filtered.length)}` : '0 resultados' }),
      buildElement('div', { class: 'pagination-controls' }, previousButton, ...pageNumberButtons, nextButton)
    );
  }
  renderTable();
  return card;
}

let reportsRefreshing = false;
async function loadAllReports({ silent = false } = {}) {
  if (reportsRefreshing) return;
  reportsRefreshing = true;
  const refreshButton = document.getElementById('actualizar-reportes');
  refreshButton.disabled = true;
  refreshButton.textContent = 'Actualizando…';
  try {
    const results = await Promise.all(REPORTS.map(async report => {
      const { data } = await api.getReport(report.route);
      return [report, extractRows(data)];
    }));
    results.forEach(([report, rows]) => reportData.set(report.route, rows));
    const sales = reportData.get('productos-vendidos') || [];
    const unsold = reportData.get('sin-ventas') || [];
    const categories = reportData.get('ventas-categoria') || [];
    const suppliers = reportData.get('proveedores-destacados') || [];
    updateKpis(sales, unsold);
    renderRanking(categories);
    renderInsights(sales, unsold, categories, suppliers);

    const root = document.getElementById('reportes');
    root.replaceChildren();
    results.forEach(([report, rows]) => {
      const card = createReportCard(report, rows);
      root.append(card);
    });
    const now = new Date();
    document.getElementById('ultima-actualizacion').textContent = `Actualizado ${now.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}`;
    if (!silent) showAlert('Los reportes se actualizaron correctamente.', 'success');
  } catch (error) {
    document.getElementById('ultima-actualizacion').textContent = 'No se pudo actualizar la información';
    if (!reportData.size) {
      document.getElementById('reportes').replaceChildren(buildElement('p', { class: 'estado error report-load-error', role: 'alert', text: error.message }));
      document.getElementById('hallazgos').replaceChildren(buildElement('p', { class: 'estado error', text: 'No fue posible consultar los reportes. Verifica la conexión con el servidor.' }));
    }
    if (!silent) showAlert(error.message, 'danger');
  } finally {
    reportsRefreshing = false;
    refreshButton.disabled = false;
    refreshButton.textContent = '↻ Actualizar datos';
  }
}

document.getElementById('actualizar-reportes').addEventListener('click', () => loadAllReports());
loadAllReports({ silent: true });
// Actualización periódica para reflejar cambios recientes en la base de datos.
// También se actualiza al volver a la pestaña del navegador.
// Si el usuario está filtrando, ordenando o paginando un informe, no se actualiza solo,
// porque volver a dibujar las tablas le borraría los filtros. La actualización automática
// se retoma cuando limpia los filtros. El botón "Actualizar datos" sí actualiza siempre.
function userIsUsingReportFilters() {
  return [...reportState.values()].some(state =>
    state.search || state.category || state.from || state.to || state.sortColumn || state.page > 1);
}
// También se omite si el cursor está dentro de un filtro (p. ej. escribiendo una fecha a medias)
function userIsTypingInReports() {
  const focusedElement = document.activeElement;
  return Boolean(focusedElement && focusedElement.closest && focusedElement.closest('#reportes')
    && /^(INPUT|SELECT)$/.test(focusedElement.tagName));
}
function refreshReportsAutomatically() {
  if (document.hidden || userIsUsingReportFilters() || userIsTypingInReports()) return;
  loadAllReports({ silent: true });
}
setInterval(refreshReportsAutomatically, 60000);
document.addEventListener('visibilitychange', refreshReportsAutomatically);
