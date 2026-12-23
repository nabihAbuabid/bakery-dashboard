import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../index.js';
import { hashPassword } from '../../js/password-hash.js';
import { fakeAirtable } from './fake-airtable.js';

const env = { AIRTABLE_TOKEN: 't', SESSION_SECRET: 's'.repeat(32), AIRTABLE_BASE_ID: 'app', ALLOWED_ORIGIN: 'https://shop.example' };
const password = 'correct horse battery';
const tables = {
  Staff: [
    { id: 'u1', fields: { Username: 'dana', 'Password hash': await hashPassword(password), Role: 'staff', Active: true } },
    { id: 'u2', fields: { Username: 'gone', 'Password hash': await hashPassword(password), Role: 'staff' } },
  ],
  Products: [{ id: 'recP', fields: { SKU: 'croissant', Name: 'Butter croissant', Category: 'Pastry', Price: 3.25, 'In stock': 4, 'Reorder level': 10, Active: true } }],
  Sales: [],
};
const airtable = fakeAirtable(tables);
globalThis.fetch = airtable.fetch;
console.error = () => {};

async function call(path, { token, body, ip = '1.1.1.1' } = {}) {
  const headers = { 'CF-Connecting-IP': ip };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await worker.fetch(new Request(`https://api.example${path}`, { method: body ? 'POST' : 'GET', headers, body: body && JSON.stringify(body) }), env);
  return { status: res.status, data: await res.json() };
}
const signIn = async () => (await call('/api/login', { body: { username: 'Dana', password } })).data.token;
const range = () => `from=${new Date(Date.now() - 86400000).toISOString()}&to=${new Date(Date.now() + 86400000).toISOString()}`;
const id = '11111111-2222-3333-4444-555555555555';

test('signed-out visitors can read and write nothing', async () => {
  const before = airtable.calls.length;
  assert.equal((await call('/api/products')).status, 401);
  assert.equal((await call(`/api/sales?${range()}`)).status, 401);
  assert.equal((await call('/api/sales', { body: { id, productId: 'croissant', qty: 1 } })).status, 401);
  assert.equal(airtable.calls.length, before, 'no database call without a session');
});

test('wrong password, unknown, inactive and injected usernames are refused', async () => {
  for (const [username, pw] of [['dana', 'nope'], ['nobody', password], ['gone', password], ["' ,TRUE(),'", password]]) {
    assert.equal((await call('/api/login', { body: { username, password: pw }, ip: '2.2.2.2' })).status, 401, username);
  }
});

test('repeated wrong passwords are slowed down', async () => {
  const attempt = () => call('/api/login', { body: { username: 'dana', password: 'nope' }, ip: '3.3.3.3' });
  for (let i = 0; i < 5; i++) assert.equal((await attempt()).status, 401);
  assert.equal((await attempt()).status, 429);
});

test('a changed or forged token is refused', async () => {
  const token = await signIn();
  const [body, sig] = token.split('.');
  assert.equal((await call('/api/products', { token: `${body}x.${sig}` })).status, 401);
  assert.equal((await call('/api/products', { token: 'a.b' })).status, 401);
});

test('a sale uses the database price and is saved once', async () => {
  const token = await signIn();
  const body = { id, productId: 'croissant', qty: 2, unitPrice: 0.01 };
  const first = await call('/api/sales', { token, body });
  assert.equal(first.status, 200);
  assert.equal(first.data.total, 6.5);
  await call('/api/sales', { token, body });
  assert.equal(tables.Sales.length, 1);
  assert.equal(tables.Sales[0].fields['Recorded by'], 'dana');
  const list = await call(`/api/sales?${range()}`, { token });
  assert.deepEqual(list.data.map(s => [s.items[0].productId, s.total]), [['croissant', 6.5]]);
});

test('bad input is refused', async () => {
  const token = await signIn();
  for (const body of [{ id: 'x', productId: 'croissant', qty: 1 }, { id, productId: 'nope', qty: 1 }, { id, productId: 'croissant', qty: 0 }, { id, productId: 'croissant', qty: 1.5 }]) {
    assert.equal((await call('/api/sales', { token, body })).status, 400);
  }
  assert.equal((await call('/api/sales?from=2020-01-01&to=2021-01-01', { token })).status, 400);
});

test('more than one page of sales is returned in full', async () => {
  const token = await signIn();
  for (let i = 0; i < 250; i++) tables.Sales.push({ id: `recS${i}`, fields: { 'Sale ID': `s${i}`, 'Sold at': new Date().toISOString(), Product: ['recP'], Quantity: 1, 'Unit price': 3.25 } });
  assert.equal((await call(`/api/sales?${range()}`, { token })).data.length, 251);
});

test('a missing secret is named', async () => {
  const res = await worker.fetch(new Request('https://api.example/api/products'), { ...env, AIRTABLE_TOKEN: undefined });
  assert.equal(res.status, 500);
  assert.equal((await res.json()).error, 'The server is not configured yet. Missing: AIRTABLE_TOKEN.');
});

test('a rejected Airtable request shows its status and code', async () => {
  globalThis.fetch = async () => Response.json({ error: { type: 'AUTHENTICATION_REQUIRED', message: 'secret detail' } }, { status: 401 });
  const res = await call('/api/login', { body: { username: 'dana', password }, ip: '4.4.4.4' });
  globalThis.fetch = airtable.fetch;
  assert.equal(res.status, 502);
  assert.equal(res.data.error, 'Could not reach the database (Airtable 401 AUTHENTICATION_REQUIRED).');
});

test('the currency list needs a session and keeps the Fixer key on the server', async () => {
  const fixerEnv = { ...env, FIXER_API_KEY: 'fixer-test-key' };
  const token = await signIn();
  const get = async (e, t = token) => {
    const res = await worker.fetch(new Request('https://api.example/api/symbols', { headers: { Authorization: `Bearer ${t}` } }), e);
    return { status: res.status, text: await res.text() };
  };
  const asked = [];
  let reply = { success: false, error: { code: 101, type: 'invalid_access_key' } };
  globalThis.fetch = async (url, init) => {
    if (!String(url).startsWith('https://data.fixer.io/')) return airtable.fetch(url, init);
    asked.push(String(url));
    return Response.json(reply);
  };
  try {
    assert.equal((await get(fixerEnv, 'a.b')).status, 401);
    assert.match((await get(env)).text, /Missing: FIXER_API_KEY/);
    assert.equal(asked.length, 0);

    const refused = await get(fixerEnv);
    assert.equal(refused.status, 502);
    assert.match(refused.text, /code 101/);
    assert.doesNotMatch(refused.text, /fixer-test-key/);

    reply = { success: true, symbols: { USD: 'United States Dollar', EUR: 'Euro' } };
    const ok = await get(fixerEnv);
    assert.deepEqual(JSON.parse(ok.text), [{ code: 'EUR', name: 'Euro' }, { code: 'USD', name: 'United States Dollar' }]);
    assert.equal(asked[1], 'https://data.fixer.io/api/symbols?access_key=fixer-test-key');
    await get(fixerEnv);
    assert.equal(asked.length, 2, 'the list is cached');
  } finally {
    globalThis.fetch = airtable.fetch;
  }
});
