/**
 * Vite + Vitest configuration for Kubeward.
 *
 * - React plugin for JSX/Fast Refresh.
 * - Tailwind v4 runs as a Vite plugin (no PostCSS config needed).
 * - "@" aliases to ./src, mirrored in tsconfig.app.json "paths".
 * - Vitest is configured here so tests share the same aliases/plugins as the app.
 * - The build splits libraries and the question bank into their own files, so
 *   a change to game code or to questions doesn't re-download the others.
 * - In development, `apiDevServer` answers /api/* with the same handlers that
 *   run as Vercel Functions in production (server/handlers.ts).
 */
/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { defineConfig, loadEnv, type Plugin, type UserConfig, type ViteDevServer } from 'vite'

/** API routes, as in api/: path -> handler name in server/handlers.ts. */
const API_ROUTES: Record<string, string> = {
  '/api/auth/register': 'register',
  '/api/auth/login': 'login',
  '/api/auth/logout': 'logout',
  '/api/auth/me': 'me',
  '/api/progress': 'progress',
  '/api/leaderboard': 'leaderboard',
}

/** Turns a Node request into a Web Request for the handlers. */
async function toRequest(req: IncomingMessage): Promise<Request> {
  const chunks: Buffer[] = []
  for await (const chunk of req) chunks.push(chunk as Buffer)
  const headers = new Headers()
  for (const [name, value] of Object.entries(req.headers)) {
    if (typeof value === 'string') headers.set(name, value)
  }
  const method = req.method ?? 'GET'
  return new Request(`http://${req.headers.host}${req.url}`, {
    method,
    headers,
    body: method === 'GET' || method === 'HEAD' ? undefined : Buffer.concat(chunks),
  })
}

/** Serves /api/* in `vite dev`, loading the handlers through Vite so edits apply at once. */
function apiDevServer(): Plugin {
  return {
    name: 'kubeward-api-dev',
    configureServer(server: ViteDevServer) {
      server.middlewares.use((req: IncomingMessage, res: ServerResponse, next: () => void) => {
        const route = API_ROUTES[(req.url ?? '').split('?')[0]!]
        if (!route) return next()
        void (async () => {
          const { api } = (await server.ssrLoadModule('/server/api.ts')) as {
            api: Record<string, (request: Request) => Promise<Response>>
          }
          const response = await api[route]!(await toRequest(req))
          res.statusCode = response.status
          response.headers.forEach((value, name) => res.setHeader(name, value))
          res.end(await response.text())
        })().catch((error: unknown) => {
          server.config.logger.error(`[api] ${String(error)}`)
          res.statusCode = 500
          res.end()
        })
      })
    },
  }
}

const config: UserConfig = {
  plugins: [react(), tailwindcss(), apiDevServer()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react',
              test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/,
            },
            {
              name: 'motion',
              test: /node_modules[\\/](motion|motion-dom|motion-utils|framer-motion)[\\/]/,
            },
            { name: 'questions', test: /src[\\/]content[\\/]bank[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    // Engine logic is pure TypeScript, so the fast "node" environment is enough.
    environment: 'node',
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts', 'server/**/*.test.ts'],
  },
}

export default defineConfig(({ mode }) => {
  // Server-only settings (the MongoDB connection) from .env.local. Only
  // MONGODB_* names are read; they never reach the browser bundle.
  Object.assign(process.env, loadEnv(mode, process.cwd(), 'MONGODB_'))
  return config
})
