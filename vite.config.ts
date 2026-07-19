import path from 'node:path'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    // Keep the default advisory threshold; vendor splits below keep chunks under it.
    chunkSizeWarningLimit: 500,
    rolldownOptions: {
      output: {
        // Split large dependencies so the main app chunk stays lean and caches independently.
        // More specific Firebase groups first — Firestore is the bulk of the SDK size.
        codeSplitting: {
          groups: [
            {
              name: 'firebase-firestore',
              test: /node_modules[/\\](?:@firebase[/\\]firestore|firebase[/\\]firestore)[/\\]/,
            },
            {
              name: 'firebase-auth',
              test: /node_modules[/\\](?:@firebase[/\\]auth|firebase[/\\]auth)[/\\]/,
            },
            {
              name: 'firebase',
              test: /node_modules[/\\](?:@firebase|firebase)[/\\]/,
            },
            {
              name: 'react-vendor',
              test: /node_modules[/\\](?:react|react-dom|react-router|react-router-dom|scheduler)[/\\]/,
            },
            {
              name: 'date-fns',
              test: /node_modules[/\\]date-fns(?:-tz)?[/\\]/,
            },
          ],
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    exclude: ['firebase/tests/**', 'e2e/**', 'node_modules/**'],
    css: true,
  },
})

