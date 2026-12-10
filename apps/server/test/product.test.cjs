const assert = require('node:assert/strict');
const { after, before, test } = require('node:test');
const { ProductSearchModule } = require('../dist/product/product-search.module');
const { startCatalogApp } = require('./catalog-test-app.cjs');

let catalog;
let manufacturer;
let hiddenManufacturer;
let alpha;
let beta;
let legacy;
let pending;
let rejected;

before(async () => {
  catalog = await startCatalogApp(ProductSearchModule, 'products');
  const { prisma } = catalog;
  manufacturer = await prisma.manufacturer.create({ data: {
    name: 'Atlas', fullName: 'Atlas Hobby', reviewStatus: 'APPROVED',
  } });
  hiddenManufacturer = await prisma.manufacturer.create({ data: { name: 'Pending Brand' } });
  const theme = await prisma.theme.create({ data: { name: '坦克', level: 0, path: '/1/' } });
  alpha = await prisma.product.create({ data: {
    name: 'Alpha Tank', officialName: 'Heavy Vehicle', modelNo: 'T-01', manufacturerId: manufacturer.id,
    themeId: theme.id, releaseDate: new Date('2024-05-09'), modelTypes: '["MILITARY_TANK","KIT"]',
    manuals: '[{"url":"https://example.com/manual.pdf","alt":"Guide"}]',
    photos: '[{"url":"https://example.com/tank.jpg"},{"url":"ftp://example.com/tank.jpg"}]',
    reviewStatus: 'APPROVED', reviewerId: 12, reviewNote: 'Internal note',
  } });
  beta = await prisma.product.create({ data: {
    name: 'Beta Nipper', manufacturerId: manufacturer.id, kind: 'TOOL_SUPPLY',
    toolType: 'TOOL', reviewStatus: 'APPROVED', status: 'DISCONTINUED',
  } });
  legacy = await prisma.product.create({ data: {
    name: 'Gamma Plane', manufacturerId: hiddenManufacturer.id, reviewStatus: 'APPROVED',
    modelTypes: 'invalid-json', tags: 'null', manuals: '{}',
  } });
  pending = await prisma.product.create({ data: { name: 'Alpha Pending', manufacturerId: manufacturer.id } });
  rejected = await prisma.product.create({ data: {
    name: 'Alpha Rejected', manufacturerId: manufacturer.id, reviewStatus: 'REJECTED',
  } });
  await prisma.productRelation.createMany({ data: [
    { productId: alpha.id, relatedProductId: beta.id },
    { productId: beta.id, relatedProductId: alpha.id },
    { productId: pending.id, relatedProductId: alpha.id },
    { productId: rejected.id, relatedProductId: alpha.id },
    { productId: legacy.id, relatedProductId: alpha.id, relationType: 'SERIES' },
  ] });
});

after(() => catalog?.close());

test('paginates approved products and hides unapproved manufacturer names', async () => {
  const first = await catalog.get('?pageSize=2&reviewStatus=PENDING');
  assert.deepEqual(first.items.map(({ name }) => name), ['Alpha Tank', 'Beta Nipper']);
  assert.equal(first.items[0].manufacturerName, 'Atlas');
  assert.equal(first.total, 3);
  const next = await catalog.get('?page=2&pageSize=2');
  assert.equal(next.page, 2);
  assert.equal(next.pageSize, 2);
  assert.equal(next.total, 3);
  assert.deepEqual(next.items.map(({ name }) => name), ['Gamma Plane']);
  assert.equal(next.items[0].manufacturerName, undefined);
});

test('applies search terms, kinds, manufacturer, statuses, and legacy subtypes before pagination', async () => {
  const model = await catalog.get(`?keyword=T-01&kinds=MODEL&manufacturerIds=${manufacturer.id}&statuses=ON_SALE&pageSize=1`);
  assert.deepEqual(model.items.map(({ id }) => id), [alpha.id]);
  assert.equal(model.total, 1);
  const subtypes = await catalog.get('?keyword=Atlas%20Hobby&modelTypes=MILITARY_TANK&toolTypes=TOOL');
  assert.deepEqual(subtypes.items.map(({ id }) => id), [alpha.id, beta.id]);
  const tools = await catalog.get('?kinds=TOOL_SUPPLY&kinds=HARDWARE&statuses=DISCONTINUED');
  assert.deepEqual(tools.items.map(({ id }) => id), [beta.id]);
  for (const query of ['keyword=Pending%20Brand', `manufacturerIds=${hiddenManufacturer.id}`]) {
    const empty = await catalog.get(`?${query}`);
    assert.equal(empty.total, 0);
  }
});

test('returns public product details with dates, media and approved competitors', async () => {
  const detail = await catalog.get(`/${alpha.id}`);
  assert.equal(detail.releaseDate, '2024-05-09');
  assert.equal(detail.themeName, '坦克');
  assert.deepEqual(detail.modelTypes, ['MILITARY_TANK', 'KIT']);
  assert.deepEqual(detail.manuals, [{ url: 'https://example.com/manual.pdf', alt: 'Guide' }]);
  assert.deepEqual(detail.photos, [{ url: 'https://example.com/tank.jpg' }]);
  assert.deepEqual(detail.competitors, [{ id: beta.id, name: beta.name }]);
  assert.equal(detail.reviewerId, undefined);
  assert.equal(detail.reviewNote, undefined);
  const oldDetail = await catalog.get(`/${legacy.id}`);
  assert.deepEqual([oldDetail.modelTypes, oldDetail.tags, oldDetail.manuals], [[], [], []]);
});

test('rejects invalid filters and hides unpublished details while preserving dropdown search', async () => {
  assert.deepEqual(await catalog.get('/search?keyword=Alpha'), [{ id: alpha.id, name: alpha.name, modelNo: 'T-01' }]);
  for (const [suffix, status] of [
    [`/${pending.id}`, 404], [`/${rejected.id}`, 404], ['/404404', 404],
    ['?statuses=UNKNOWN', 400], ['?manufacturerIds=0', 400], ['?pageSize=101', 400],
  ]) {
    const response = await fetch(`${catalog.baseUrl}${suffix}`);
    assert.equal(response.status, status);
    await response.text();
  }
});
