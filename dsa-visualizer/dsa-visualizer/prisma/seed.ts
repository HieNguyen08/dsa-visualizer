// Creates or promotes the administrator named by SEED_ADMIN_EMAIL. It never adds content.
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { registerSchema } from '../src/lib/validations';

// Constructing the client also loads .env.
const prisma = new PrismaClient();

async function main() {
  const { SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD } = process.env;
  if (!SEED_ADMIN_EMAIL || !SEED_ADMIN_PASSWORD) {
    throw new Error('Cần đặt SEED_ADMIN_EMAIL và SEED_ADMIN_PASSWORD');
  }
  const parsed = registerSchema
    .pick({ email: true, password: true })
    .safeParse({ email: SEED_ADMIN_EMAIL, password: SEED_ADMIN_PASSWORD });
  if (!parsed.success) throw new Error(parsed.error.issues.map((i) => i.message).join('; '));
  const { email } = parsed.data;

  const matches = await prisma.$queryRaw<{ id: string; role: string; isActive: boolean }[]>`
    SELECT "id", "role"::text AS "role", "isActive" FROM "users" WHERE lower("email") = ${email}`;
  if (matches.length > 1) throw new Error(`Có nhiều tài khoản dùng email ${email}, hãy xử lý thủ công`);
  const [existing] = matches;
  if (existing?.role === 'ADMIN' && existing.isActive) {
    console.log(`${email} đã là quản trị viên, không có thay đổi`);
    return;
  }

  const password = await bcrypt.hash(parsed.data.password, 12);
  if (existing) {
    // Registration does not verify addresses, so whoever created this account must
    // not keep access: replace the password and revoke every session.
    await prisma.user.update({
      where: { id: existing.id },
      data: { role: 'ADMIN', isActive: true, password, sessionVersion: { increment: 1 } },
    });
    console.log(`Đã cấp quyền quản trị và đặt lại mật khẩu cho ${email}`);
    return;
  }
  const taken = await prisma.user.count({ where: { username: 'admin' } });
  const username = taken ? `admin_${Date.now().toString(36)}` : 'admin';
  await prisma.user.create({ data: { email, username, name: 'Quản trị viên', password, role: 'ADMIN' } });
  console.log(`Đã tạo quản trị viên ${email} (${username})`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
