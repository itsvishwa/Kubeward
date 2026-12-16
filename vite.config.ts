/**
 * Vite + Vitest configuration for Kubeward.
 *
 * - React plugin for JSX/Fast Refresh.
 * - Tailwind v4 runs as a Vite plugin (no PostCSS config needed).
 * - "@" aliases to ./src, mirrored in tsconfig.app.json "paths".
 * - Vitest is configured here so tests share the same aliases/plugins as the app.
 */
/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    // Engine logic is pure TypeScript, so the fast "node" environment is enough.
    environment: 'node',
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
  },
})
