import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { createApi } from './server/api.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    server: { strictPort: true },
    cacheDir: process.env.AUTH_DB ? 'node_modules/.vite-test' : 'node_modules/.vite',
    plugins: [react(), {
      name: 'auth-api',
      configureServer(server) {
        const port = server.config.server.port
        const api = createApi({
          origins: [`http://localhost:${port}`, `http://127.0.0.1:${port}`],
          ...(process.env.AUTH_DB ? { database: process.env.AUTH_DB } : { supabase: { url: env.SUPABASE_URL, key: env.SUPABASE_SECRET_KEY } }),
        })
        server.middlewares.use(api.handle)
        server.httpServer.once('close', api.close)
      },
    }],
  }
})
