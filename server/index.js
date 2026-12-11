import { createServer } from 'node:http'
import { existsSync, readFileSync } from 'node:fs'
import { resolve, extname, sep } from 'node:path'
import { createApi } from './api.js'

const api = createApi({
  secure: process.env.NODE_ENV === 'production',
  ...(process.env.AUTH_DB ? { database: process.env.AUTH_DB } : { supabase: { url: process.env.SUPABASE_URL, key: process.env.SUPABASE_SECRET_KEY } }),
  ...(process.env.APP_ORIGIN ? { origins: [process.env.APP_ORIGIN] } : {}),
})
const root = resolve('dist')
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' }
createServer((req, res) => api.handle(req, res, () => {
  if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405); return res.end() }
  let path
  try { path = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname)) }
  catch { res.writeHead(400); return res.end() }
  if (path !== root && !path.startsWith(root + sep)) { res.writeHead(403); return res.end() }
  if (path === root || !extname(path)) path = resolve(root, 'index.html')
  if (!existsSync(path)) { res.writeHead(404); return res.end('Run npm run build first.') }
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Content-Type', types[extname(path)] || 'application/octet-stream')
  res.end(req.method === 'HEAD' ? undefined : readFileSync(path))
})).listen(Number(process.env.PORT || 3000), '127.0.0.1', () => console.log('App running at http://localhost:' + (process.env.PORT || 3000)))
