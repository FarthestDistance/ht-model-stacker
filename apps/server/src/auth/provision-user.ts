import { PrismaClient } from '@prisma/client';
import { PermissionEnum } from '@model-stacker/data';
import { hashPassword } from './password';

async function provisionUser() {
  const [rawAccount, target, option, ...extra] = process.argv.slice(2);
  const account = rawAccount?.trim();
  const password = process.env.MODEL_STACKER_ACCOUNT_PASSWORD;
  const userId = target?.startsWith('--user-id=') ? Number(target.slice('--user-id='.length)) : undefined;
  if (!account || account.length > 100 || !target?.trim() || extra.length ||
      (option && option !== '--admin') ||
      (userId !== undefined && (!Number.isSafeInteger(userId) || userId < 1 || option))) {
    throw new Error('用法：pnpm user:create <账号> <昵称> [--admin] 或 pnpm user:create <账号> --user-id=<ID>');
  }
  if (!password || password.length < 12 || password.length > 256) {
    throw new Error('请通过 MODEL_STACKER_ACCOUNT_PASSWORD 提供 12～256 字符的密码');
  }
  const passwordHash = await hashPassword(password);
  const prisma = new PrismaClient();
  try {
    if (userId !== undefined) {
      await prisma.userCredential.create({ data: { userId, account, passwordHash } });
    } else {
      await prisma.user.create({
        data: {
          nickname: target.trim(),
          permissions: JSON.stringify(option === '--admin' ? [PermissionEnum.ADMIN] : []),
          credential: { create: { account, passwordHash } },
        },
      });
    }
    console.log(`已创建账号 ${account}`);
  } finally {
    await prisma.$disconnect();
  }
}

provisionUser().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : '创建账号失败');
  process.exitCode = 1;
});
