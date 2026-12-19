/* Sample data for The Bakery Shop.
 * Until a real point-of-sale feed is connected, the dashboard uses 30 days of
 * seeded sample sales (about 150 orders a day, with a morning and a lunch
 * peak). The same seed always gives the same sales, so numbers stay stable
 * between visits. Sales recorded in the app are kept in localStorage.
 */
(function () {
  'use strict';

  const PRODUCTS = [
    { id: 'croissant',   name: 'Butter croissant',    category: 'Pastry', price: 3.25, reorderLevel: 40, stock: 0 },
    { id: 'pain-choc',   name: 'Pain au chocolat',    category: 'Pastry', price: 3.75, reorderLevel: 30, stock: 0 },
    { id: 'cinnamon',    name: 'Cinnamon roll',       category: 'Pastry', price: 4.25, reorderLevel: 20, stock: 0 },
    { id: 'almond',      name: 'Almond croissant',    category: 'Pastry', price: 4.50, reorderLevel: 15, stock: 0 },
    { id: 'sourdough',   name: 'Sourdough loaf',      category: 'Bread',  price: 7.50, reorderLevel: 15, stock: 0 },
    { id: 'baguette',    name: 'Baguette',            category: 'Bread',  price: 3.50, reorderLevel: 25, stock: 0 },
    { id: 'multigrain',  name: 'Multigrain loaf',     category: 'Bread',  price: 6.75, reorderLevel: 10, stock: 0 },
    { id: 'focaccia',    name: 'Rosemary focaccia',   category: 'Bread',  price: 5.25, reorderLevel: 8,  stock: 0 },
    { id: 'carrot-cake', name: 'Carrot cake slice',   category: 'Cakes',  price: 5.50, reorderLevel: 12, stock: 0 },
    { id: 'choc-cake',   name: 'Chocolate cake slice',category: 'Cakes',  price: 5.75, reorderLevel: 12, stock: 0 },
    { id: 'cheesecake',  name: 'Cheesecake slice',    category: 'Cakes',  price: 6.00, reorderLevel: 8,  stock: 0 },
    { id: 'latte',       name: 'Latte',               category: 'Drinks', price: 4.25, reorderLevel: 0,  stock: 0 },
    { id: 'espresso',    name: 'Espresso',            category: 'Drinks', price: 2.75, reorderLevel: 0,  stock: 0 },
    { id: 'tea',         name: 'Pot of tea',          category: 'Drinks', price: 3.00, reorderLevel: 0,  stock: 0 },
    { id: 'juice',       name: 'Fresh orange juice',  category: 'Drinks', price: 4.00, reorderLevel: 10, stock: 0 },
    { id: 'cookie',      name: 'Oat cookie',          category: 'Other',  price: 2.25, reorderLevel: 30, stock: 0 },
    { id: 'quiche',      name: 'Spinach quiche',      category: 'Other',  price: 6.50, reorderLevel: 6,  stock: 0 },
  ];

  // How often each product is picked for an order line (higher = more popular).
  const WEIGHTS = {
    croissant: 16, 'pain-choc': 10, cinnamon: 7, almond: 5, sourdough: 6, baguette: 8,
    multigrain: 3, focaccia: 3, 'carrot-cake': 3, 'choc-cake': 4, cheesecake: 2,
    latte: 14, espresso: 8, tea: 4, juice: 3, cookie: 6, quiche: 3,
  };

  // Relative number of orders in each opening hour, 6 am to 8 pm.
  // Peaks around 8 am (morning) and 12 pm (lunch).
  const HOUR_SHAPE = {
    6: 3, 7: 9, 8: 14, 9: 11, 10: 7, 11: 8, 12: 12, 13: 10,
    14: 6, 15: 6, 16: 5, 17: 4, 18: 3, 19: 2,
  };
  const OPEN_HOUR = 6;
  const CLOSE_HOUR = 20; // exclusive: last orders 7:59 pm
  const DAYS = 30;
  const STORAGE_KEY = 'bakery-dashboard.recorded-sales.v1';

  // Small seeded random generator (mulberry32).
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function dayKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function seedFor(key) {
    let h = 2166136261;
    for (let i = 0; i < key.length; i++) {
      h ^= key.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function pickWeighted(rand, entries, total) {
    let r = rand() * total;
    for (const [id, w] of entries) {
      r -= w;
      if (r <= 0) return id;
    }
    return entries[entries.length - 1][0];
  }

  const productById = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
  const weightEntries = Object.entries(WEIGHTS);
  const weightTotal = weightEntries.reduce((s, [, w]) => s + w, 0);
  const hourTotal = Object.values(HOUR_SHAPE).reduce((s, v) => s + v, 0);

  // Generate the sample sales for one day. If `until` is given (today), only
  // sales before that moment are returned.
  function generateDay(date, until) {
    const key = dayKey(date);
    const rand = rng(seedFor(key));
    const weekday = date.getDay();
    // Weekends are busier, Mondays a little quieter.
    const dayFactor = weekday === 6 ? 1.25 : weekday === 0 ? 1.1 : weekday === 1 ? 0.85 : 1;
    const target = Math.round((135 + rand() * 30) * dayFactor);
    const sales = [];
    let n = 0;

    for (let hour = OPEN_HOUR; hour < CLOSE_HOUR; hour++) {
      const count = Math.round(target * HOUR_SHAPE[hour] / hourTotal * (0.85 + rand() * 0.3));
      for (let i = 0; i < count; i++) {
        const ts = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour, Math.floor(rand() * 60), Math.floor(rand() * 60));
        const lines = 1 + (rand() < 0.45 ? 1 : 0) + (rand() < 0.15 ? 1 : 0);
        const items = [];
        for (let l = 0; l < lines; l++) {
          const productId = pickWeighted(rand, weightEntries, weightTotal);
          const existing = items.find(it => it.productId === productId);
          const qty = rand() < 0.8 ? 1 : 2 + Math.floor(rand() * 3);
          if (existing) existing.qty += qty;
          else items.push({ productId, qty, unitPrice: productById[productId].price });
        }
        const total = round2(items.reduce((s, it) => s + it.qty * it.unitPrice, 0));
        if (!until || ts < until) {
          sales.push({ id: `${key}-${++n}`, timestamp: ts.toISOString(), items, total });
        }
      }
    }
    sales.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
    return sales;
  }

  function round2(n) { return Math.round(n * 100) / 100; }

  function loadRecorded() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }

  function saveRecorded(list) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch (e) { /* storage full or blocked */ }
  }

  // Opening stock for today, seeded so it is stable; a few items run low.
  function stockLevels(todaySales) {
    const rand = rng(seedFor('stock-' + dayKey(new Date())));
    const sold = {};
    for (const s of todaySales) for (const it of s.items) sold[it.productId] = (sold[it.productId] || 0) + it.qty;
    return PRODUCTS.filter(p => p.reorderLevel > 0).map(p => {
      // Roughly 300 items sell a day, split by popularity.
      const expectedDaily = ((WEIGHTS[p.id] || 1) / weightTotal) * 300;
      const opening = Math.round(expectedDaily * (0.8 + rand() * 0.9) + p.reorderLevel * (0.4 + rand() * 0.8));
      return { ...p, stock: Math.max(0, opening - (sold[p.id] || 0)) };
    });
  }

  window.BakeryData = {
    PRODUCTS,
    productById,
    // Product ids from most to least popular.
    BEST_SELLERS: weightEntries.slice().sort((a, b) => b[1] - a[1]).map(([id]) => id),
    OPEN_HOUR,
    CLOSE_HOUR,
    DAYS,
    dayKey,
    round2,

    // All sales for the given local day: sample sales plus recorded ones.
    salesFor(date) {
      const now = new Date();
      const isToday = dayKey(date) === dayKey(now);
      const sample = generateDay(date, isToday ? now : null);
      const key = dayKey(date);
      const recorded = loadRecorded().filter(s => dayKey(new Date(s.timestamp)) === key);
      return sample.concat(recorded).sort((a, b) => a.timestamp.localeCompare(b.timestamp));
    },

    recordSale(productId, qty) {
      const p = productById[productId];
      if (!p || !(qty > 0)) throw new Error('Pick a product and a quantity.');
      const now = new Date();
      const sale = {
        id: `rec-${now.getTime()}`,
        timestamp: now.toISOString(),
        items: [{ productId, qty, unitPrice: p.price }],
        total: round2(p.price * qty),
        recorded: true,
      };
      const list = loadRecorded();
      list.push(sale);
      saveRecorded(list);
      return sale;
    },

    stockLevels,
  };
})();
