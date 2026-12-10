const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { after, before, test } = require('node:test');
const { Module } = require('@nestjs/common');
const { ConfigModule } = require('@nestjs/config');
const { hashPassword } = require('../dist/auth/password');
const { ManufacturerAdminModule } = require('../dist/manufacturer/manufacturer-admin.module');
const { startCatalogApp } = require('./catalog-test-app.cjs');

let catalog;
let origin;
let administrator;
let ordinary;
let pending;
const password = randomBytes(24).toString('hex');

async function request(path = '', { method = 'GET', token = administrator, body } = {}) {
  const response = await fetch(`${catalog.baseUrl}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, data: (await response.json()).data };
}

before(async () => {
  class AdminTestModule {}
  Module({ imports: [
    ConfigModule.forRoot({ load: [() => ({ JWT_SECRET: randomBytes(32).toString('hex') })], isGlobal: true, ignoreEnvFile: true }),
    ManufacturerAdminModule,
  ] })(AdminTestModule);
  catalog = await startCatalogApp(AdminTestModule, 'admin/manufacturers');
  origin = new URL(catalog.baseUrl).origin;
  const passwordHash = await hashPassword(password);
  for (const [account, permissions] of [['reviewer', '["ADMIN"]'], ['customer', '[]']]) {
    await catalog.prisma.user.create({ data: {
      nickname: account, permissions, credential: { create: { account, passwordHash } },
    } });
    const login = await fetch(`${origin}/api/auth/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ account, password }),
    });
    assert.equal(login.status, 201);
    const { token } = (await login.json()).data;
    if (account === 'reviewer') administrator = token;
    else ordinary = token;
  }
  pending = await catalog.prisma.manufacturer.create({ data: { name: 'Pending maker' } });
});

after(() => catalog?.close());

test('protects management routes with authentication and the admin permission', async () => {
  assert.equal((await request('', { token: null })).status, 401);
  assert.equal((await request('', { token: ordinary })).status, 403);
  assert.equal((await request('', { method: 'POST', token: ordinary, body: { name: 'Forbidden' } })).status, 403);
  assert.equal((await request(`/${pending.id}`, { method: 'DELETE', token: ordinary })).status, 403);
  const result = await request('?reviewStatus=PENDING&pageSize=1');
  assert.equal(result.status, 200);
  assert.equal(result.data.total, 1);
  assert.equal(result.data.items[0].id, pending.id);
  assert.equal((await fetch(`${origin}/api/manufacturers/${pending.id}`)).status, 404);
});

test('creates public catalog entries, updates only specified fields, and deletes unreferenced entries', async () => {
  const created = await request('', { method: 'POST', body: {
    name: '  Atlas  ', fullName: 'Atlas Models', country: 'France', website: 'https://example.com', description: 'Test',
  } });
  assert.equal(created.status, 201);
  assert.equal(created.data.name, 'Atlas');
  assert.equal(created.data.reviewStatus, 'APPROVED');
  assert.match(created.data.dataUpdatedAt, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  const path = `/${created.data.id}`;
  const expectedWebsite = 'https://example.com/';
  assert.equal((await request(path)).data.website, expectedWebsite);
  const updated = await request(path, { method: 'PATCH', body: { country: null, status: 'INACTIVE' } });
  assert.equal(updated.status, 200);
  assert.equal(updated.data.country, undefined);
  assert.equal(updated.data.status, 'INACTIVE');
  assert.equal(updated.data.website, expectedWebsite);
  assert.equal(updated.data.fullName, 'Atlas Models');
  const publicResponse = await fetch(`${origin}/api/manufacturers${path}`);
  assert.equal((await publicResponse.json()).data.status, 'INACTIVE');
  assert.equal((await request(path, { method: 'DELETE' })).status, 200);
  assert.equal((await request(path)).status, 404);
});

test('validates submitted fields and reports name collisions', async () => {
  for (const body of [{ name: '   ' }, { name: 'Bad url', website: 'ftp://example.com' }, { name: 'Bad status', status: 2 }]) {
    assert.equal((await request('', { method: 'POST', body })).status, 400);
  }
  assert.equal((await request('', { method: 'POST', body: { name: pending.name } })).status, 409);
});

test('preserves manufacturers referenced by products, stacks, articles, or submissions', async () => {
  const { prisma } = catalog;
  const user = await prisma.user.findFirstOrThrow();
  const relations = [
    (id) => prisma.product.create({ data: { name: 'Product', manufacturerId: id } }),
    (id) => prisma.stack.create({ data: { userId: user.id, itemName: 'Private stack', manufacturerId: id } }),
    (id) => prisma.article.create({ data: { title: 'Article', content: 'Content', manufacturers: { connect: { id } } } }),
    (id) => prisma.productSubmission.create({ data: { userId: user.id, name: 'Product draft', manufacturerId: id } }),
    (id) => prisma.manufacturerSubmission.create({ data: { userId: user.id, name: 'Submitted', linkedManufacturerId: id } }),
  ];
  for (const [index, relate] of relations.entries()) {
    const maker = await prisma.manufacturer.create({ data: { name: `Referenced maker ${index}` } });
    await relate(maker.id);
    assert.equal((await request(`/${maker.id}`, { method: 'DELETE' })).status, 409);
    assert.equal((await request(`/${maker.id}`)).status, 200);
  }
});
