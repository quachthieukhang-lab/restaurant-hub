import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    env: {
      // Prisma kết nối lazy nên các test không chạm DB vẫn chạy được khi chưa có Postgres.
      DATABASE_URL:
        process.env.DATABASE_URL ??
        'postgresql://restaurant:restaurant@localhost:5432/restaurant_hub?schema=public',
      // Khoa chi dung cho test, khong dung o moi truong that.
      AUTH_SECRET: 'test-only-auth-secret-0123456789abcdef',
    },
  },
});
