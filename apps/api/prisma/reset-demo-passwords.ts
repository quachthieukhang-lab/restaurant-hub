// Đặt mật khẩu mọi nhân viên = SEED_EMPLOYEE_PASSWORD. Chỉ dùng cho DB dev
// đã seed trước khi có đăng nhập: `pnpm db:reset-passwords`.
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { hashPassword } from '../src/common/password.js';
import { PrismaClient } from '../src/generated/prisma/client.js';

const MIN_PASSWORD_LENGTH = 8;

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to reset passwords when NODE_ENV=production');
  }
  const password = process.env.SEED_EMPLOYEE_PASSWORD;
  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(
      `SEED_EMPLOYEE_PASSWORD must be set (at least ${MIN_PASSWORD_LENGTH} characters)`,
    );
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });
  try {
    const { count } = await prisma.employee.updateMany({
      data: { passwordHash: await hashPassword(password) },
    });
    process.stdout.write(`Reset password for ${count} employees.\n`);
  } finally {
    await prisma.$disconnect();
  }
}

await main();
