(function () {
  'use strict';

  const D = window.BakeryData;
  const $ = (sel, root = document) => root.querySelector(sel);
  const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const money0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  const num = new Intl.NumberFormat('en-US');
  const weekdayFmt = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
  const longDateFmt = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const els = {
    day: $('#day'),
    dayLabel: $('#day-label'),
    main: $('#main'),
    loading: $('#state-loading'),
    login: $('#state-login'),
    loginForm: $('#login-form'),
    loginUser: $('#login-user'),
    loginPass: $('#login-pass'),
    loginError: $('#login-error'),
    signOut: $('.btn-signout'),
    recordError: $('#record-error'),
    footnote: $('.footnote'),
    empty: $('#state-empty'),
    error: $('#state-error'),
    errorText: $('#error-text'),
    ready: $('#state-ready'),
    kpis: $('#kpis'),
    hoursChart: $('#hours-chart'),
    hoursSummary: $('#hours-summary'),
    topList: $('#top-list'),
    topSummary: $('#top-summary'),
    catList: $('#cat-list'),
    catSummary: $('#cat-summary'),
    stockList: $('#stock-list'),
    stockSummary: $('#stock-summary'),
    dialog: $('#record-dialog'),
    form: $('#record-form'),
    product: $('#record-product'),
    qty: $('#record-qty'),
    total: $('#record-total'),
    toast: $('#toast'),
    products: $('#state-products'),
    productsSummary: $('#products-summary'),
    productSearch: $('#product-search'),
    productCategory: $('#product-category'),
    productRows: $('#product-rows'),
    productsNone: $('#products-none'),
    exportButton: $('.action-bar [data-action="export"]'),
    currencies: $('#state-currencies'),
    currenciesSummary: $('#currencies-summary'),
    currencySearch: $('#currency-search'),
    currencyRows: $('#currency-rows'),
    currenciesNone: $('#currencies-none'),
  };

  // Chart series colors, in the fixed order from the spec (as CSS classes).
  const SERIES = ['s1', 's2', 's3', 's4'];
  // A product always keeps the same color: the four best sellers overall get
  // the brand series colors in order, every other product a neutral color.
  const productColor = {};
  D.PRODUCTS.forEach(p => { productColor[p.id] = 'neutral'; });
  D.BEST_SELLERS.slice(0, SERIES.length).forEach((id, i) => { productColor[id] = SERIES[i]; });

  let selected = startOfDay(new Date());

  // Which screen is open: sales, #products or #currencies.
  const viewFromHash = () => ({ '#products': 'products', '#currencies': 'currencies' }[location.hash] || 'sales');
  let view = viewFromHash();

  /* ---------- Embedding: keep buttons clear of a host's bottom bar ---------- */
  (function setOverlayOffset() {
    const params = new URLSearchParams(location.search);
    let offset = params.get('overlay');
    if (offset === null) {
      let embedded = false;
      try { embedded = window.self !== window.top; } catch (e) { embedded = true; }
      if (embedded) offset = '72';
    }
    if (offset !== null && /^\d{1,3}$/.test(offset)) {
      document.documentElement.style.setProperty('--overlay-offset', offset + 'px');
    }
  })();

  /* ---------- Helpers ---------- */
  function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function isToday(d) { return D.dayKey(d) === D.dayKey(new Date()); }
  function hourLabel(h) {
    const suffix = h < 12 ? 'am' : 'pm';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12} ${suffix}`;
  }
  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k === 'style') node.style.cssText = v;
      else node.setAttribute(k, v);
    }
    for (const c of [].concat(children)) if (c != null) node.append(c);
    return node;
  }

  function metrics(sales) {
    const revenue = D.round2(sales.reduce((s, x) => s + x.total, 0));
    const orders = sales.length;
    const items = sales.reduce((s, x) => s + x.items.reduce((a, it) => a + it.qty, 0), 0);
    return { revenue, orders, avg: orders ? revenue / orders : 0, items };
  }

  // Sales of a day, cut at the same time of day as `cutoff` (used to compare
  // "today so far" with the same weekday last week by the same time).
  function salesUntilTimeOfDay(date, cutoff) {
    const all = D.salesFor(date);
    if (!cutoff) return all;
    const limit = new Date(date.getFullYear(), date.getMonth(), date.getDate(), cutoff.getHours(), cutoff.getMinutes(), cutoff.getSeconds());
    return all.filter(s => new Date(s.timestamp) < limit);
  }

  /* ---------- State switching ---------- */
  function show(state) {
    for (const k of ['loading', 'login', 'empty', 'error', 'ready', 'products', 'currencies']) els[k].hidden = k !== state;
    document.body.classList.toggle('signed-out', state === 'login');
    els.signOut.hidden = !D.remote || state === 'login';
    els.main.setAttribute('aria-busy', state === 'loading' ? 'true' : 'false');
  }

  let loadId = 0;
  function load({ delay = 350 } = {}) {
    const id = ++loadId;
    if (view === 'currencies') { loadCurrencies(id); return; }
    show('loading');
    const wait = reduceMotion || D.remote ? 0 : delay;
    window.setTimeout(async () => {
      try {
        await D.prepare(selected);
        if (id !== loadId) return; // a newer load replaced this one
        if (D.remote) fillProducts();
        render();
      } catch (err) {
        if (id !== loadId) return;
        if (err && err.status === 401) { closeRecord(); show('login'); return; }
        console.error(err);
        els.errorText.textContent = 'Something went wrong while reading the sales data. ' + (err && err.message ? err.message : '');
        show('error');
      }
    }, wait);
  }

  /* ---------- Rendering ---------- */
  function showView() {
    document.body.classList.toggle('view-products', view === 'products');
    document.body.classList.toggle('view-currencies', view === 'currencies');
    els.exportButton.hidden = view !== 'sales';
    for (const tab of document.querySelectorAll('.view-tab')) {
      if (tab.dataset.view === view) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
    }
  }

  function render() {
    if (view === 'products') {
      renderProducts();
      show('products');
      return;
    }
    const today = isToday(selected);
    const now = new Date();
    els.dayLabel.textContent = (today ? 'Today, ' : '') + longDateFmt.format(selected);

    const sales = D.salesFor(selected);
    if (!sales.length) {
      show('empty');
      return;
    }

    renderKpis(sales, today ? now : null);
    renderHours(sales, today ? now.getHours() : null);
    renderTop(sales);
    renderCategories(sales);
    renderStock();
    show('ready');
  }

  function renderKpis(sales, cutoff) {
    const cur = metrics(sales);
    const lastWeekDate = addDays(selected, -7);
    const prev = metrics(salesUntilTimeOfDay(lastWeekDate, cutoff));
    const compareLabel = `vs. last ${weekdayFmt.format(lastWeekDate)}${cutoff ? ' by now' : ''}`;

    // Sparkline: the 7 days ending on the selected day (full days, except today so far).
    const week = [];
    for (let i = 6; i >= 0; i--) {
      const d = addDays(selected, -i);
      week.push(metrics(i === 0 ? sales : D.salesFor(d)));
    }

    const defs = [
      { key: 'revenue', label: 'Revenue', fmt: v => money0.format(v), full: v => money.format(v) },
      { key: 'orders', label: 'Orders', fmt: v => num.format(v), full: v => num.format(v) },
      { key: 'avg', label: 'Average ticket', fmt: v => money.format(v), full: v => money.format(v) },
      { key: 'items', label: 'Items sold', fmt: v => num.format(v), full: v => num.format(v) },
    ];

    els.kpis.replaceChildren(...defs.map(def => {
      const v = cur[def.key];
      const p = prev[def.key];
      const change = p ? (v - p) / p : 0;
      const pct = Math.round(change * 1000) / 10;
      const dir = pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat';
      const arrow = dir === 'up' ? '▲' : dir === 'down' ? '▼' : '■';
      const sign = pct > 0 ? '+' : '';
      const changeText = `${sign}${pct.toFixed(1)}%`;
      const spoken = `${def.label}: ${def.full(v)}, ${dir === 'flat' ? 'no change' : (dir === 'up' ? 'up ' : 'down ') + Math.abs(pct).toFixed(1) + ' percent'} ${compareLabel}.`;

      return el('article', { class: 'card kpi', 'aria-label': spoken }, [
        el('h3', { class: 'kpi-label', text: def.label }),
        el('p', { class: 'kpi-value', text: def.fmt(v) }),
        el('p', { class: `kpi-change ${dir}` }, [
          el('span', { 'aria-hidden': 'true', text: arrow + ' ' }),
          el('span', { text: changeText }),
          el('span', { class: 'kpi-compare', text: ' ' + compareLabel }),
        ]),
        sparkline(week.map(m => m[def.key])),
      ]);
    }));
  }

  function sparkline(values) {
    const ns = 'http://www.w3.org/2000/svg';
    const w = 100, h = 28, pad = 3;
    const max = Math.max(...values), min = Math.min(...values);
    const span = max - min || 1;
    const pts = values.map((v, i) => {
      const x = (i / (values.length - 1)) * w;
      const y = h - pad - ((v - min) / span) * (h - pad * 2);
      return [x, y];
    });
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('class', 'spark');
    svg.setAttribute('aria-hidden', 'true');
    const area = document.createElementNS(ns, 'path');
    area.setAttribute('d', `M0,${h} L${pts.map(p => p.join(',')).join(' L')} L${w},${h} Z`);
    area.setAttribute('class', 'spark-area');
    const line = document.createElementNS(ns, 'polyline');
    line.setAttribute('points', pts.map(p => p.join(',')).join(' '));
    line.setAttribute('class', 'spark-line');
    line.setAttribute('vector-effect', 'non-scaling-stroke');
    svg.append(area, line);
    return svg;
  }

  function renderHours(sales, currentHour) {
    const byHour = {};
    for (let h = D.OPEN_HOUR; h < D.CLOSE_HOUR; h++) byHour[h] = { revenue: 0, orders: 0 };
    for (const s of sales) {
      const h = new Date(s.timestamp).getHours();
      if (byHour[h]) { byHour[h].revenue += s.total; byHour[h].orders += 1; }
    }
    const hours = Object.keys(byHour).map(Number);
    const max = Math.max(...hours.map(h => byHour[h].revenue), 1);
    const busiest = hours.reduce((a, b) => (byHour[b].revenue > byHour[a].revenue ? b : a), hours[0]);

    let summary = `Busiest hour: ${hourLabel(busiest)}, ${money0.format(byHour[busiest].revenue)} from ${byHour[busiest].orders} orders.`;
    if (currentHour != null && byHour[currentHour]) {
      summary += ` This hour so far: ${money0.format(byHour[currentHour].revenue)}.`;
    }
    els.hoursSummary.textContent = summary;

    els.hoursChart.replaceChildren(...hours.map(h => {
      const pct = (byHour[h].revenue / max) * 100;
      const isNow = h === currentHour;
      const classes = ['hour'];
      if (isNow) classes.push('now');
      if (h === busiest) classes.push('busiest');
      return el('div', { class: classes.join(' ') }, [
        el('span', { class: 'hour-value', text: h === busiest || isNow ? money0.format(byHour[h].revenue) : '' }),
        el('div', { class: 'hour-track' }, el('div', { class: 'hour-bar', style: `height:${pct.toFixed(1)}%` })),
        el('span', { class: 'hour-label' + (h % 2 ? ' odd' : ''), text: hourLabel(h).replace(' ', '') }),
      ]);
    }));
  }

  function aggregate(sales, keyFn) {
    const map = new Map();
    for (const s of sales) for (const it of s.items) {
      const k = keyFn(it);
      const row = map.get(k) || { units: 0, revenue: 0 };
      row.units += it.qty;
      row.revenue += it.qty * it.unitPrice;
      map.set(k, row);
    }
    return [...map.entries()].map(([k, v]) => ({ key: k, ...v })).sort((a, b) => b.revenue - a.revenue);
  }

  function barRow(name, detail, pct, colorClass, rank) {
    return el('li', { class: 'bar-row' }, [
      el('div', { class: 'bar-text' }, [
        el('span', { class: 'bar-name' }, [rank ? el('span', { class: 'bar-rank', text: rank + '.' }) : null, name]),
        el('span', { class: 'bar-detail', text: detail }),
      ]),
      el('div', { class: 'bar-track', 'aria-hidden': 'true' }, el('div', { class: `bar-fill ${colorClass}`, style: `width:${Math.max(pct, 2).toFixed(1)}%` })),
    ]);
  }

  function renderTop(sales) {
    const rows = aggregate(sales, it => it.productId).slice(0, 5);
    const max = rows[0] ? rows[0].revenue : 1;
    els.topList.replaceChildren(...rows.map((r, i) => {
      const p = D.productById[r.key];
      return barRow(p.name, `${num.format(r.units)} sold · ${money0.format(r.revenue)}`, (r.revenue / max) * 100, productColor[r.key] || 'neutral', i + 1);
    }));
    els.topSummary.textContent = rows[0]
      ? `Best seller: ${D.productById[rows[0].key].name}, ${num.format(rows[0].units)} sold for ${money0.format(rows[0].revenue)}.`
      : '';
  }

  function renderCategories(sales) {
    const cats = ['Bread', 'Pastry', 'Cakes', 'Drinks', 'Other'];
    const agg = aggregate(sales, it => D.productById[it.productId].category);
    for (const c of cats) if (!agg.find(r => r.key === c)) agg.push({ key: c, units: 0, revenue: 0 });
    const total = agg.reduce((s, r) => s + r.revenue, 0) || 1;
    const max = agg[0].revenue || 1;
    els.catList.replaceChildren(...agg.map(r => {
      const share = Math.round((r.revenue / total) * 100);
      return barRow(r.key, `${share}% · ${money0.format(r.revenue)}`, (r.revenue / max) * 100, 'category');
    }));
    els.catSummary.textContent = `${agg[0].key} leads with ${Math.round((agg[0].revenue / total) * 100)}% of revenue.`;
  }

  function renderStock() {
    const todaySales = D.salesFor(startOfDay(new Date()));
    const low = D.stockLevels(todaySales)
      .filter(p => p.stock < p.reorderLevel)
      .sort((a, b) => a.stock / a.reorderLevel - b.stock / b.reorderLevel);
    els.stockSummary.textContent = low.length
      ? `${low.length} item${low.length === 1 ? '' : 's'} below reorder level right now.`
      : 'Everything is above its reorder level.';
    if (!low.length) {
      els.stockList.replaceChildren(el('li', { class: 'stock-ok', text: 'All stocked up.' }));
      return;
    }
    els.stockList.replaceChildren(...low.map(p => el('li', { class: 'stock-row' + (p.stock === 0 ? ' out' : '') }, [
      el('span', { class: 'stock-name', text: p.name }),
      el('span', { class: 'stock-qty' }, [
        el('strong', { text: p.stock === 0 ? 'Out of stock' : `${p.stock} left` }),
        el('span', { class: 'stock-reorder', text: ` · reorder at ${p.reorderLevel}` }),
      ]),
    ])));
  }

  /* ---------- All products ---------- */
  const CATEGORIES = ['Bread', 'Pastry', 'Cakes', 'Drinks', 'Other'];

  // Every product, including ones no longer on sale, with today's stock.
  function allProducts() {
    if (D.remote) return D.PRODUCTS;
    const todaySales = D.salesFor(startOfDay(new Date()));
    const stock = new Map(D.stockLevels(todaySales).map(p => [p.id, p.stock]));
    return D.PRODUCTS.map(p => ({ ...p, active: true, stock: stock.get(p.id) || 0 }));
  }

  // A reorder level of 0 means stock is not counted (drinks made to order).
  function productStatus(p) {
    if (!p.active) return { text: 'Not on sale', kind: 'off' };
    if (!p.reorderLevel) return { text: 'On sale', kind: 'ok' };
    if (p.stock <= 0) return { text: 'Out of stock', kind: 'low' };
    if (p.stock < p.reorderLevel) return { text: 'Low stock', kind: 'low' };
    return { text: 'In stock', kind: 'ok' };
  }

  function renderProducts() {
    const all = allProducts();
    const query = els.productSearch.value.trim().toLowerCase();
    const category = els.productCategory.value;
    const rank = c => { const i = CATEGORIES.indexOf(c); return i < 0 ? CATEGORIES.length : i; };
    const rows = all
      .filter(p => (!category || p.category === category) && (!query || `${p.name} ${p.id}`.toLowerCase().includes(query)))
      .sort((a, b) => rank(a.category) - rank(b.category) || a.name.localeCompare(b.name));

    const onSale = all.filter(p => p.active).length;
    const low = all.filter(p => productStatus(p).kind === 'low').length;
    els.productsSummary.textContent = `${all.length} product${all.length === 1 ? '' : 's'}, ${onSale} on sale, ${low} low or out of stock.`;
    els.productsNone.hidden = rows.length > 0;

    // data-label names each value when the rows stack into cards on a phone.
    const cell = (label, text, cls) => el('td', { 'data-label': label, class: cls || '', text });
    els.productRows.replaceChildren(...rows.map(p => {
      const status = productStatus(p);
      return el('tr', {}, [
        el('th', { scope: 'row' }, [
          el('span', { class: 'product-name', text: p.name }),
          el('span', { class: 'product-sku', text: p.id }),
        ]),
        cell('Category', p.category),
        cell('Price', money.format(p.price), 'num'),
        cell('In stock', p.reorderLevel ? num.format(p.stock) : 'Not counted', 'num'),
        cell('Reorder at', p.reorderLevel ? num.format(p.reorderLevel) : '—', 'num'),
        cell('Sold', p.sold == null ? '—' : num.format(p.sold), 'num'),
        el('td', { 'data-label': 'Status' }, el('span', { class: `status ${status.kind}`, text: status.text })),
      ]);
    }));
  }

  /* ---------- Currency symbols ---------- */
  let currencies = [];

  // Fixer gives codes and names; the browser knows the symbol for most codes.
  function currencySymbol(code) {
    try {
      const parts = new Intl.NumberFormat('en-US', { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol' }).formatToParts(0);
      return parts.find(p => p.type === 'currency').value;
    } catch (e) { return code; }
  }

  async function loadCurrencies(id) {
    show('loading');
    try {
      const list = await D.currencies();
      if (id !== loadId) return;
      currencies = list.map(c => ({ ...c, symbol: currencySymbol(c.code) }));
      renderCurrencies();
    } catch (err) {
      if (id !== loadId) return;
      if (err.status === 401) { show('login'); return; }
      currencies = [];
      els.currencyRows.replaceChildren();
      els.currenciesNone.hidden = true;
      els.currenciesSummary.textContent = `Couldn't load the currency list. ${err.message}`;
    }
    show('currencies');
  }

  function renderCurrencies() {
    const query = els.currencySearch.value.trim().toLowerCase();
    const rows = currencies.filter(c => !query || `${c.code} ${c.name}`.toLowerCase().includes(query));
    els.currenciesSummary.textContent = `${currencies.length} currencies, from Fixer.`;
    els.currenciesNone.hidden = rows.length > 0 || !currencies.length;
    els.currencyRows.replaceChildren(...rows.map(c => el('tr', {}, [
      el('th', { scope: 'row' }, el('span', { class: 'product-name', text: c.name })),
      el('td', { 'data-label': 'Code', text: c.code }),
      el('td', { 'data-label': 'Symbol', text: c.symbol }),
    ])));
  }

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(msg) {
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { els.toast.hidden = true; }, 3200);
  }

  /* ---------- Actions ---------- */
  function exportCsv() {
    const sales = D.salesFor(selected);
    if (!sales.length) { toast('No sales to export for this day.'); return; }
    const rows = [['sale_id', 'time', 'product', 'category', 'qty', 'unit_price', 'line_total']];
    for (const s of sales) for (const it of s.items) {
      const p = D.productById[it.productId];
      rows.push([s.id, new Date(s.timestamp).toLocaleTimeString('en-US', { hour12: false }), p.name, p.category, it.qty, it.unitPrice.toFixed(2), (it.qty * it.unitPrice).toFixed(2)]);
    }
    const csv = rows.map(r => r.map(v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = el('a', { href: URL.createObjectURL(blob), download: `bakery-sales-${D.dayKey(selected)}.csv` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast(`Exported ${sales.length} sales.`);
  }

  let qty = 1;
  let saleId = null; // kept while one sale is being saved or retried
  function updateRecordTotal() {
    const p = D.productById[els.product.value];
    els.qty.textContent = qty;
    els.total.textContent = money.format(p ? p.price * qty : 0);
  }

  function openRecord() {
    qty = 1;
    saleId = null;
    els.recordError.hidden = true;
    updateRecordTotal();
    if (typeof els.dialog.showModal === 'function') els.dialog.showModal();
    else els.dialog.setAttribute('open', '');
  }

  function closeRecord() {
    if (typeof els.dialog.close === 'function') els.dialog.close();
    else els.dialog.removeAttribute('open');
  }

  function fillProducts() {
    const chosen = els.product.value;
    els.product.replaceChildren();
    const byCat = {};
    for (const p of D.activeProducts()) (byCat[p.category] = byCat[p.category] || []).push(p);
    for (const [cat, list] of Object.entries(byCat)) {
      const group = el('optgroup', { label: cat });
      for (const p of list) group.append(el('option', { value: p.id, text: `${p.name} — ${money.format(p.price)}` }));
      els.product.append(group);
    }
    if (chosen && D.productById[chosen]) els.product.value = chosen;
    updateRecordTotal();
  }

  function setupRecordForm() {
    fillProducts();
    els.product.addEventListener('change', updateRecordTotal);
    els.form.addEventListener('click', e => {
      const step = e.target.closest('[data-step]');
      if (step) {
        qty = Math.min(99, Math.max(1, qty + Number(step.dataset.step)));
        updateRecordTotal();
      }
      if (e.target.closest('[data-action="cancel"]')) closeRecord();
    });
    // A different product or quantity is a different sale.
    els.form.addEventListener('input', () => { saleId = null; });
    els.form.addEventListener('click', e => { if (e.target.closest('[data-step]')) saleId = null; });
    let saving = false;
    els.form.addEventListener('submit', async e => {
      e.preventDefault();
      if (saving) return;
      saving = true;
      els.recordError.hidden = true;
      try {
        if (D.remote && !saleId) saleId = crypto.randomUUID();
        const sale = await D.recordSale(els.product.value, qty, saleId);
        closeRecord();
        selected = startOfDay(new Date());
        els.day.value = D.dayKey(selected);
        load({ delay: 0 });
        toast(`Recorded ${money.format(sale.total)}.`);
      } catch (err) {
        if (err.status === 401) { closeRecord(); show('login'); return; }
        els.recordError.textContent = err.message;
        els.recordError.hidden = false;
      } finally {
        saving = false;
      }
    });
  }

  function setupLogin() {
    if (!D.remote) return;
    els.footnote.textContent = 'Sales are saved in Airtable.';
    els.loginForm.addEventListener('submit', async e => {
      e.preventDefault();
      const button = $('button', els.loginForm);
      button.disabled = true;
      els.loginError.hidden = true;
      try {
        await D.signIn(els.loginUser.value.trim(), els.loginPass.value);
        els.loginPass.value = '';
        load();
      } catch (err) {
        els.loginError.textContent = err.message;
        els.loginError.hidden = false;
      } finally {
        button.disabled = false;
      }
    });
  }

  function setupDayPicker() {
    const today = startOfDay(new Date());
    els.day.max = D.dayKey(today);
    els.day.min = D.dayKey(addDays(today, -(D.DAYS - 1)));
    els.day.value = D.dayKey(today);
    els.day.addEventListener('change', () => {
      if (!els.day.value) { els.day.value = D.dayKey(selected); return; }
      const [y, m, d] = els.day.value.split('-').map(Number);
      let picked = new Date(y, m - 1, d);
      if (picked > today) picked = today;
      if (picked < addDays(today, -(D.DAYS - 1))) picked = addDays(today, -(D.DAYS - 1));
      selected = picked;
      els.day.value = D.dayKey(selected);
      load();
    });
  }

  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-action]');
    if (!btn || btn.closest('form')) return;
    const action = btn.dataset.action;
    if (action === 'record') openRecord();
    else if (action === 'export') exportCsv();
    else if (action === 'refresh') { D.refresh(); load(); }
    else if (action === 'signout') { loadId++; D.signOut(); show('login'); }
  });

  // Filtering works on the products already loaded.
  els.productSearch.addEventListener('input', () => renderProducts());
  els.productCategory.addEventListener('change', () => renderProducts());
  els.currencySearch.addEventListener('input', () => { if (currencies.length) renderCurrencies(); });
  window.addEventListener('hashchange', () => {
    view = viewFromHash();
    showView();
    if (els.login.hidden) load();
  });

  showView();
  setupDayPicker();
  setupRecordForm();
  setupLogin();
  load({ delay: 250 });
})();
