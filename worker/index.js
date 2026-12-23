/* The Bakery Shop — API between the dashboard and Airtable (spec.md, section 9).
 * Runs as a Cloudflare Worker. The Airtable token lives only here, as a secret.
 *
 * Secrets: AIRTABLE_TOKEN, SESSION_SECRET, FIXER_API_KEY (currency list only)
 * Variables: AIRTABLE_BASE_ID, ALLOWED_ORIGIN
 */
import { verifyPassword } from '../js/password-hash.js';

const AIRTABLE_URL = 'https://api.airtable.com/v0';
const FIXER_URL = 'https://data.fixer.io/api/symbols';
// Fixer plans have a monthly request limit and the list rarely changes.
const SYMBOLS_CACHE_MS = 24 * 3600 * 1000;
const SESSION_HOURS = 12;
const MAX_RANGE_DAYS = 9;
const LOGIN_WINDOW_MS = 5 * 60 * 1000;
const LOGIN_MAX_TRIES = 5;
const USERNAME_RE = /^[a-z0-9._-]{2,40}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Best effort: each Worker instance keeps its own counter.
const loginTries = new Map();
let symbolsCache;

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

/* ---------- Airtable ---------- */
async function airtable(env, path, init = {}) {
  const res = await fetch(`${AIRTABLE_URL}/${env.AIRTABLE_BASE_ID}/${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${env.AIRTABLE_TOKEN}`, 'Content-Type': 'application/json' },
  });
  if (res.status === 429) throw new HttpError(503, 'The database is busy. Try again in 30 seconds.');
  if (!res.ok) {
    const text = await res.text();
    console.error('Airtable', res.status, text);
    // Status and error code only, so a setup mistake can be told apart.
    const code = (text.match(/"(?:type|error)"\s*:\s*"([A-Z_]+)"/) || [])[1];
    throw new HttpError(502, `Could not reach the database (Airtable ${res.status}${code ? ' ' + code : ''}).`);
  }
  return res.json();
}

async function listAll(env, table, params = {}) {
  const records = [];
  let offset;
  do {
    const query = new URLSearchParams({ pageSize: '100', ...params });
    if (offset) query.set('offset', offset);
    const page = await airtable(env, `${table}?${query}`);
    records.push(...page.records);
    offset = page.offset;
    // Airtable allows 5 requests a second per base.
    if (offset) await new Promise(r => setTimeout(r, 210));
  } while (offset);
  return records;
}

function toProduct(r) {
  const f = r.fields;
  return {
    recordId: r.id,
    id: f.SKU,
    name: f.Name || f.SKU,
    category: f.Category || 'Other',
    price: f.Price || 0,
    reorderLevel: f['Reorder level'] || 0,
    stock: f['In stock'] || 0,
    sold: f.Sold || 0,
    active: f.Active === true,
  };
}

async function listProducts(env) {
  return (await listAll(env, 'Products')).filter(r => r.fields.SKU).map(toProduct);
}

function toSale(r, skuByRecord) {
  const f = r.fields;
  const productId = skuByRecord.get((f.Product || [])[0]);
  const qty = f.Quantity || 0;
  const unitPrice = f['Unit price'] || 0;
  if (!productId || !f['Sold at']) return null;
  return {
    id: f['Sale ID'] || r.id,
    timestamp: new Date(f['Sold at']).toISOString(),
    items: [{ productId, qty, unitPrice }],
    total: Math.round(qty * unitPrice * 100) / 100,
  };
}

/* ---------- Fixer ---------- */
async function listSymbols(env) {
  if (symbolsCache && Date.now() - symbolsCache.at < SYMBOLS_CACHE_MS) return symbolsCache.list;
  if (!env.FIXER_API_KEY) throw new HttpError(500, 'The server is not configured yet. Missing: FIXER_API_KEY.');

  // The key travels in the address, so the address and fetch errors are never logged.
  let res, data;
  try {
    res = await fetch(`${FIXER_URL}?access_key=${encodeURIComponent(env.FIXER_API_KEY)}`);
    data = await res.json();
  } catch (e) {
    throw new HttpError(502, `Could not reach Fixer${res ? ` (${res.status})` : ''}.`);
  }
  // Fixer reports most failures as "success": false with a code.
  if (!res.ok || !data.success || !data.symbols) {
    const code = Number(data?.error?.code) || res.status;
    console.error('Fixer', res.status, code);
    throw new HttpError(502, `Fixer refused the request (code ${code}).`);
  }
  const list = Object.entries(data.symbols)
    .map(([code, name]) => ({ code, name: String(name) }))
    .sort((a, b) => a.code.localeCompare(b.code));
  symbolsCache = { at: Date.now(), list };
  return list;
}

/* ---------- Sessions ---------- */
const b64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64url = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

function hmacKey(env) {
  return crypto.subtle.importKey('raw', new TextEncoder().encode(env.SESSION_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

async function createToken(env, user) {
  const body = b64url(new TextEncoder().encode(JSON.stringify({ ...user, exp: Date.now() + SESSION_HOURS * 3600 * 1000 })));
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(env), new TextEncoder().encode(body));
  return `${body}.${b64url(sig)}`;
}

async function requireUser(env, request) {
  const [body, sig] = (request.headers.get('Authorization') || '').replace(/^Bearer /, '').split('.');
  try {
    if (body && sig && await crypto.subtle.verify('HMAC', await hmacKey(env), fromB64url(sig), new TextEncoder().encode(body))) {
      const user = JSON.parse(new TextDecoder().decode(fromB64url(body)));
      if (user.exp > Date.now()) return user;
    }
  } catch (e) { /* malformed token */ }
  throw new HttpError(401, 'Please sign in.');
}

/* ---------- Routes ---------- */
async function login(env, request) {
  const input = await request.json().catch(() => ({}));
  const username = String(input.username || '').trim().toLowerCase();
  const password = String(input.password || '');

  const key = `${request.headers.get('CF-Connecting-IP') || ''}|${username}`;
  const now = Date.now();
  const tries = (loginTries.get(key) || []).filter(t => now - t < LOGIN_WINDOW_MS);
  if (tries.length >= LOGIN_MAX_TRIES) throw new HttpError(429, 'Too many attempts. Wait a few minutes.');
  tries.push(now);
  loginTries.set(key, tries);

  const wrong = new HttpError(401, 'Wrong username or password.');
  if (!USERNAME_RE.test(username) || !password || password.length > 200) throw wrong;

  // The username is validated above, so it is safe inside the formula.
  const [record] = await listAll(env, 'Staff', { filterByFormula: `AND(LOWER({Username})='${username}', {Active})` });
  if (!record || !await verifyPassword(password, record.fields['Password hash'] || '')) throw wrong;

  loginTries.delete(key);
  const user = { username, role: record.fields.Role || 'staff' };
  return { token: await createToken(env, user), user };
}

async function listSales(env, url) {
  const from = new Date(url.searchParams.get('from') || '');
  const to = new Date(url.searchParams.get('to') || '');
  const span = to - from;
  if (!(span > 0) || span > MAX_RANGE_DAYS * 86400 * 1000 + 3600 * 1000) throw new HttpError(400, 'Bad date range.');

  const products = await listProducts(env);
  const skuByRecord = new Map(products.map(p => [p.recordId, p.id]));
  const records = await listAll(env, 'Sales', {
    filterByFormula: `AND(NOT(IS_BEFORE({Sold at}, '${from.toISOString()}')), IS_BEFORE({Sold at}, '${to.toISOString()}'))`,
  });
  return records.map(r => toSale(r, skuByRecord)).filter(Boolean)
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
}

async function recordSale(env, request, user) {
  const input = await request.json().catch(() => ({}));
  const { id, productId, qty } = input;
  if (!UUID_RE.test(id || '') || !Number.isInteger(qty) || qty < 1 || qty > 99) throw new HttpError(400, 'Pick a product and a quantity.');
  const products = await listProducts(env);
  const product = products.find(p => p.id === productId && p.active);
  if (!product) throw new HttpError(400, 'Unknown product.');

  // Upsert on "Sale ID": sending the same sale twice saves it once.
  const result = await airtable(env, 'Sales', {
    method: 'PATCH',
    body: JSON.stringify({
      performUpsert: { fieldsToMergeOn: ['Sale ID'] },
      records: [{ fields: {
        'Sale ID': id,
        'Sold at': new Date().toISOString(),
        Product: [product.recordId],
        Quantity: qty,
        'Unit price': product.price,
        'Recorded by': user.username,
      } }],
    }),
  });
  return toSale(result.records[0], new Map([[product.recordId, product.id]]));
}

async function route(env, request) {
  const url = new URL(request.url);
  const is = (method, path) => request.method === method && url.pathname === path;
  if (is('POST', '/api/login')) return login(env, request);
  const user = await requireUser(env, request);
  if (is('GET', '/api/symbols')) return listSymbols(env);
  if (is('GET', '/api/products')) return (await listProducts(env)).map(({ recordId, ...p }) => p);
  if (is('GET', '/api/sales')) return listSales(env, url);
  if (is('POST', '/api/sales')) return recordSale(env, request, user);
  throw new HttpError(404, 'Not found.');
}

export default {
  async fetch(request, env) {
    const headers = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Max-Age': '86400',
      'Cache-Control': 'no-store',
      Vary: 'Origin',
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    try {
      // Names only (they are public in this repository), so setup mistakes show.
      const missing = ['AIRTABLE_TOKEN', 'SESSION_SECRET'].filter(name => !env[name]);
      if (missing.length) throw new HttpError(500, `The server is not configured yet. Missing: ${missing.join(', ')}.`);
      return Response.json(await route(env, request), { headers });
    } catch (err) {
      const status = err instanceof HttpError ? err.status : 500;
      if (!(err instanceof HttpError)) console.error(err);
      return Response.json({ error: err instanceof HttpError ? err.message : 'Something went wrong.' }, { status, headers });
    }
  },
};
