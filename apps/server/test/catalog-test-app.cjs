const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { dirname, join } = require('node:path');
const { Test } = require('@nestjs/testing');
const { PrismaClient } = require('@prisma/client');
const { TransformInterceptor } = require('../dist/common/transform.interceptor');
const { PrismaModule } = require('../dist/prisma/prisma.module');
const { PrismaService } = require('../dist/prisma/prisma.service');

async function startCatalogApp(featureModule, route) {
  const directory = await mkdtemp(join(tmpdir(), 'model-stacker-test-'));
  const datasourceUrl = `file:${join(directory, 'catalog.db').replaceAll('\\', '/')}`;
  let prisma;
  let app;

  async function close() {
    await app?.close();
    await prisma?.$disconnect();
    await rm(directory, { recursive: true, force: true });
  }

  try {
    const manifest = require.resolve('prisma/package.json');
    const prismaCli = join(dirname(manifest), require(manifest).bin.prisma);
    execFileSync(process.execPath, [prismaCli, 'db', 'push', '--skip-generate'], {
      cwd: join(__dirname, '..'),
      env: { ...process.env, DATABASE_URL: datasourceUrl },
      stdio: 'pipe',
    });
    prisma = new PrismaClient({ datasourceUrl });
    const module = await Test.createTestingModule({ imports: [PrismaModule, featureModule] })
      .overrideProvider(PrismaService).useValue(prisma)
      .compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalInterceptors(new TransformInterceptor());
    await app.listen(0, '127.0.0.1');

    const baseUrl = `${await app.getUrl()}/api/${route}`;
    async function get(suffix = '') {
      const response = await fetch(`${baseUrl}${suffix}`);
      assert.equal(response.status, 200);
      const body = await response.json();
      assert.equal(body.code, 0);
      return body.data;
    }
    return { prisma, baseUrl, get, close };
  } catch (error) {
    await close();
    throw error;
  }
}

module.exports = { startCatalogApp };
