import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

if (!process.env.TEST_DATABASE_URL) {
  console.warn('TEST_DATABASE_URL chưa được đặt: bỏ qua các bài kiểm thử cần cơ sở dữ liệu');
}

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // `server-only` throws outside a React Server bundle.
      'server-only': fileURLToPath(new URL('./tests/server-only.ts', import.meta.url)),
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    // Database tests share one database.
    fileParallelism: false,
    env: {
      // Always set, so Prisma never falls back to the development URL in .env.
      DATABASE_URL: process.env.TEST_DATABASE_URL || 'postgresql://test-database-url-is-not-set.invalid/none',
      ANTHROPIC_API_KEY: '',
      AI_MODEL: '',
    },
  },
});
