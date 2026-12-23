/* Data layer. Without an API address the dashboard keeps using the sample data
 * in data.js. With one, the same calls are answered from Airtable through the
 * Worker, after sign-in.
 */
(function () {
  'use strict';

  const D = window.BakeryData;
  const apiUrl = ((window.BAKERY_CONFIG || {}).apiUrl || '').replace(/\/+$/, '');
  D.remote = Boolean(apiUrl);

  if (!D.remote) {
    D.prepare = async () => {};
    D.refresh = () => {};
    D.activeProducts = () => D.PRODUCTS;
    D.currencies = async () => { throw new Error('The currency list needs the database connection.'); };
    return;
  }

  const SESSION_KEY = 'bakery-dashboard.session.v1';
  const salesByDay = new Map();
  let todayLoadedAt = 0;
  // The currency list is kept for a day to spare the Fixer request limit.
  const SYMBOLS_KEY = 'bakery-dashboard.currencies.v1';

  function readSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch (e) { return null; }
  }
  let session = readSession();

  function signOut() {
    session = null;
    salesByDay.clear();
    try { localStorage.removeItem(SESSION_KEY); } catch (e) { /* blocked */ }
  }

  async function api(path, body) {
    const headers = {};
    if (body) headers['Content-Type'] = 'application/json';
    if (session) headers.Authorization = `Bearer ${session.token}`;
    let res;
    try {
      res = await fetch(apiUrl + path, { method: body ? 'POST' : 'GET', headers, body: body && JSON.stringify(body) });
    } catch (e) {
      throw new Error('No connection. Check the internet and try again.');
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || 'Something went wrong.');
      err.status = res.status;
      if (res.status === 401 && session) signOut();
      throw err;
    }
    return data;
  }

  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

  function setProducts(list) {
    // Mutate in place: app.js holds references to these.
    D.PRODUCTS.length = 0;
    for (const key of Object.keys(D.productById)) delete D.productById[key];
    for (const p of list) { D.PRODUCTS.push(p); D.productById[p.id] = p; }
  }

  Object.assign(D, {
    user: () => session && session.user,

    async signIn(username, password) {
      session = null;
      session = await api('/api/login', { username, password });
      try { localStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch (e) { /* stays signed in until reload */ }
    },

    signOut,

    // Loads what the screens of `selected` need: that day, the six before it
    // and the same weekday last week. Days already loaded are reused.
    async prepare(selected) {
      if (!session) { const err = new Error('Please sign in.'); err.status = 401; throw err; }
      const todayKey = D.dayKey(new Date());
      if (Date.now() - todayLoadedAt > 60000) salesByDay.delete(todayKey);
      const missing = [];
      for (let i = 7; i >= 0; i--) {
        const day = addDays(selected, -i);
        if (!salesByDay.has(D.dayKey(day))) missing.push(day);
      }
      const products = api('/api/products');
      if (missing.length) {
        const from = missing[0];
        const to = addDays(missing[missing.length - 1], 1);
        const sales = await api(`/api/sales?from=${from.toISOString()}&to=${to.toISOString()}`);
        for (let day = from; day < to; day = addDays(day, 1)) salesByDay.set(D.dayKey(day), []);
        for (const s of sales) {
          const list = salesByDay.get(D.dayKey(new Date(s.timestamp)));
          if (list) list.push(s);
        }
        if (missing.some(d => D.dayKey(d) === todayKey)) todayLoadedAt = Date.now();
      }
      setProducts(await products);
    },

    async currencies() {
      if (!session) { const err = new Error('Please sign in.'); err.status = 401; throw err; }
      try {
        const saved = JSON.parse(localStorage.getItem(SYMBOLS_KEY));
        if (saved && Date.now() - saved.at < 86400000) return saved.list;
      } catch (e) { /* blocked or damaged: ask the server */ }
      const list = await api('/api/symbols');
      try { localStorage.setItem(SYMBOLS_KEY, JSON.stringify({ at: Date.now(), list })); } catch (e) { /* blocked */ }
      return list;
    },

    refresh() { salesByDay.delete(D.dayKey(new Date())); },

    salesFor(date) { return salesByDay.get(D.dayKey(date)) || []; },

    stockLevels() { return D.PRODUCTS.filter(p => p.active && p.reorderLevel > 0); },

    activeProducts: () => D.PRODUCTS.filter(p => p.active),

    // `id` stays the same when a failed save is retried, so it is saved once.
    async recordSale(productId, qty, id) {
      const sale = await api('/api/sales', { id, productId, qty });
      const list = salesByDay.get(D.dayKey(new Date(sale.timestamp)));
      if (list && !list.some(s => s.id === sale.id)) list.push(sale);
      return sale;
    },
  });
})();
