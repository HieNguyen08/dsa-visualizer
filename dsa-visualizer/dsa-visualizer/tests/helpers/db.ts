import type { Role, User } from '@prisma/client';
import { beforeEach, describe } from 'vitest';
import { prisma } from '@/lib/prisma';

const url = process.env.TEST_DATABASE_URL;

/** A suite that starts every test with empty tables; skipped without a test database. */
export function describeDb(name: string, suite: () => void) {
  describe.skipIf(!url)(name, () => {
    beforeEach(cleanDatabase);
    suite();
  });
}

async function cleanDatabase() {
  const [{ name }] = await prisma.$queryRaw<{ name: string }[]>`SELECT current_database()::text AS name`;
  if (!name.includes('test')) throw new Error(`Từ chối xóa dữ liệu của "${name}": tên không chứa "test"`);
  await prisma.$executeRaw`TRUNCATE "users", "audit_logs", "rate_limits", "analytics" CASCADE`;
}

let counter = 0;
export function createUser(data: Partial<User> & { role?: Role } = {}): Promise<User> {
  const n = ++counter;
  return prisma.user.create({
    data: { email: `user${n}@example.com`, username: `user${n}`, name: `User ${n}`, password: 'unused-hash', ...data },
  });
}
