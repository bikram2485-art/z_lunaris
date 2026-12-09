import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, '.'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setupTests.ts'],
    include: ['tests/ui/**/*.test.tsx', 'tests/api/**/*.test.ts'],
    exclude: ['**/node_modules/**', '**/dist/**', 'tests/e2e/**'],
    coverage: {
      provider: 'v8',
      include: [
        'src/server/routes/**',
        'src/server/validation/requestSchemas.ts',
        'src/server/scenarios/**',
        'src/utils/**',
      ],
      thresholds: {
        lines: 80,
      },
    },
  },
});
