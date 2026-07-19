import { defineConfig } from 'vitest/config'

/**
 * Separate Vitest config for Firestore Security Rules tests.
 * These require the Firestore emulator (see `pnpm test:rules`).
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['firebase/tests/**/*.test.ts'],
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
})
