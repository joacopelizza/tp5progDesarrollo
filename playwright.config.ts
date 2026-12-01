import { existsSync, readFileSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

if (existsSync('.env')) {
  for (const line of readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const match = /^([A-Z][A-Z0-9_]*)=(.*)$/.exec(line.trim());
    if (match?.[1] && process.env[match[1]] === undefined) {
      process.env[match[1]] = (match[2] ?? '').replace(/^['"]|['"]$/g, '');
    }
  }
}

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 30_000,
  reporter: 'list',
  use: {
    baseURL: `http://127.0.0.1:${process.env.E2E_APP_PORT || '8081'}`,
    headless: true,
  },
  webServer: {
    command: 'docker compose -f docker-compose.yml -f docker-compose.e2e.yml up --build',
    url: `http://127.0.0.1:${process.env.E2E_APP_PORT || '8081'}/api/salud`,
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
