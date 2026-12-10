import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { mkdirSync } from 'node:fs'
import { createApi } from './server/api.js'

export default defineConfig({
  server: { strictPort: true },
  cacheDir: process.env.AUTH_DB ? 'node_modules/.vite-test' : 'node_modules/.vite',
  plugins: [react(), {
    name: 'local-auth-api',
    configureServer(server) {
      mkdirSync('server/data', { recursive: true })
      const port = server.config.server.port
      const api = createApi({ origins: [`http://localhost:${port}`, `http://127.0.0.1:${port}`], ...(process.env.AUTH_DB ? { database: process.env.AUTH_DB } : {}) })
      server.middlewares.use(api.handle)
      server.httpServer.once('close', api.close)
    },
  }],
})
