import { execSync } from 'node:child_process';

const TEST_DATABASE_URL = 'postgresql://mezbon:mezbon@localhost:5432/mezbon_test?schema=public';

/** Brings the test database up to date before any e2e file runs. */
export default function setup(): void {
  // Through the shell, so `npx` resolves on Windows too (npx.cmd).
  execSync('npx prisma migrate deploy', {
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    stdio: 'pipe',
  });
}
