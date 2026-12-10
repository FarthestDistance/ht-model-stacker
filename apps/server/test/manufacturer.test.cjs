const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { dirname, join } = require('node:path');
const { after, before, test } = require('node:test');
const { Test } = require('@nestjs/testing');
const { PrismaClient } = require('@prisma/client');
const { TransformInterceptor } = require('../dist/common/transform.interceptor');
const { ManufacturerSearchModule } = require('../dist/manufacturer/manufacturer-search.module');
const { PrismaModule } = require('../dist/prisma/prisma.module');
const { PrismaService } = require('../dist/prisma/prisma.service');

let app;
let prisma;
let directory;
let baseUrl;
let approvedId;
let pendingId;
let rejectedId;

before(async () => {
  directory = await mkdtemp(join(tmpdir(), 'model-stacker-test-'));
  const datasourceUrl = `file:${join(directory, 'manufacturer.db').replaceAll('\\', '/')}`;
  const prismaPackagePath = require.resolve('prisma/package.json');
  const prismaCli = join(dirname(prismaPackagePath), require(prismaPackagePath).bin.prisma);
  execFileSync(process.execPath, [prismaCli, 'db', 'push', '--skip-generate'], {
    cwd: join(__dirname, '..'),
    env: { ...process.env, DATABASE_URL: datasourceUrl },
    stdio: 'pipe',
  });

  prisma = new PrismaClient({ datasourceUrl });
  const approved = await prisma.manufacturer.create({
    data: {
      name: 'Alpha', fullName: 'Alpha Models', country: 'Japan', description: 'Precision kits',
      status: 'ACTIVE', website: 'https://example.com/', dataUpdatedAt: new Date(2026, 0, 15, 12),
      reviewStatus: 'APPROVED', reviewerId: 101, reviewNote: 'internal',
    },
  });
  approvedId = approved.id;
  const pending = await prisma.manufacturer.create({
    data: { name: 'Alpha Pending', country: 'Germany', reviewStatus: 'PENDING' },
  });
  pendingId = pending.id;
  const rejected = await prisma.manufacturer.create({
    data: { name: 'Alpha Rejected', country: 'France', reviewStatus: 'REJECTED' },
  });
  rejectedId = rejected.id;
  await prisma.manufacturer.createMany({
    data: [
      { name: 'Beta', country: 'Japan', status: 'INACTIVE', reviewStatus: 'APPROVED' },
      { name: 'Gamma', country: 'China', status: 'ACTIVE', reviewStatus: 'APPROVED' },
      { name: 'Omega', status: 'ACTIVE', reviewStatus: 'APPROVED', website: 'ftp://example.com/' },
    ],
  });

  const module = await Test.createTestingModule({ imports: [PrismaModule, ManufacturerSearchModule] })
    .overrideProvider(PrismaService).useValue(prisma)
    .compile();
  app = module.createNestApplication();
  app.setGlobalPrefix('api');
  app.useGlobalInterceptors(new TransformInterceptor());
  await app.listen(0, '127.0.0.1');
  baseUrl = `${await app.getUrl()}/api/manufacturers`;
});

after(async () => {
  await app?.close();
  await prisma?.$disconnect();
  if (directory) await rm(directory, { recursive: true, force: true });
});

async function get(suffix = '') {
  const response = await fetch(`${baseUrl}${suffix}`);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.code, 0);
  return body.data;
}

test('paginates only approved manufacturers in name order', async () => {
  const first = await get('?page=1&pageSize=2&reviewStatus=PENDING');
  assert.deepEqual(first.items.map(({ name }) => name), ['Alpha', 'Beta']);
  assert.equal(first.page, 1);
  assert.equal(first.pageSize, 2);
  assert.equal(first.total, 4);

  const second = await get('?page=2&pageSize=2');
  assert.deepEqual(second.items.map(({ name }) => name), ['Gamma', 'Omega']);
  assert.equal(second.total, 4);
  assert.equal(second.items.at(-1).website, undefined);
});

test('applies keyword, country, and status filters before counting and paging', async () => {
  const result = await get('?keyword=%20MODELS%20&countries=Japan&countries=China&statuses=ACTIVE&pageSize=1');
  assert.deepEqual(result.items.map(({ name }) => name), ['Alpha']);
  assert.equal(result.total, 1);

  const multiple = await get('?country=Japan&statuses=ACTIVE&statuses=INACTIVE');
  assert.deepEqual(multiple.items.map(({ name }) => name), ['Alpha', 'Beta']);
  assert.equal(multiple.total, 2);

  assert.deepEqual(await get('?countries=France'), { items: [], total: 0, page: 1, pageSize: 20 });
});

test('returns distinct countries from approved records and preserves the search dropdown response', async () => {
  assert.deepEqual(await get('/countries'), ['China', 'Japan']);
  assert.deepEqual(await get('/search?keyword=Alpha'), [{ id: approvedId, name: 'Alpha' }]);
  assert.deepEqual(await get('/search?keyword=%20'), []);
});

test('serves approved details without internal review metadata', async () => {
  const detail = await get(`/${approvedId}`);
  assert.equal(detail.name, 'Alpha');
  assert.equal(detail.website, 'https://example.com/');
  assert.equal(detail.dataUpdatedAt, '2026-01-15 12:00:00');
  assert.equal(detail.reviewerId, undefined);
  assert.equal(detail.reviewNote, undefined);

  for (const id of [pendingId, rejectedId, 999999]) {
    const response = await fetch(`${baseUrl}/${id}`);
    assert.equal(response.status, 404);
    await response.text();
  }
});

test('rejects invalid pagination and status parameters', async () => {
  for (const suffix of ['?page=0', '?page=1.5', '?pageSize=101', '?statuses=UNKNOWN', '/invalid']) {
    const response = await fetch(`${baseUrl}${suffix}`);
    assert.equal(response.status, 400);
    await response.text();
  }
});
