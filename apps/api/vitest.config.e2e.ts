import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.e2e-spec.ts'],
    globalSetup: ['./test/global-setup.ts'],
    // One database for all files: run them one after another.
    fileParallelism: false,
    hookTimeout: 60_000,
    testTimeout: 30_000,
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: 'postgresql://mezbon:mezbon@localhost:5432/mezbon_test?schema=public',
      JWT_SECRET: 'test-secret-test-secret-test-secret-test-secret',
      // No Redis in tests: they move the clock and call sweep() themselves.
      TIMERS: 'off',
      UPLOAD_DIR: './uploads-test',
      UZS_PER_USD: '12000',
    },
  },
});
