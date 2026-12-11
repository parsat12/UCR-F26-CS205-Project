import { randomBytes, randomUUID, createHash, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { emptyData, validateData } from '../src/utils/data.js'
import { openSqlite, openSupabase } from './store.js'

const deriveKey = promisify(scrypt)
const hashToken = token => createHash('sha256').update(token).digest('hex')
const sessionAge = 7 * 24 * 60 * 60

function duplicateAccount(error) {
  return error.code === '23505' || (error.code === 'ERR_SQLITE_ERROR' && error.message.includes('UNIQUE'))
}

export function createApi({ database, supabase, secure = false, origins = ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3000', 'http://127.0.0.1:3000'] } = {}) {
  const store = database ? openSqlite(database) : openSupabase(supabase?.url, supabase?.key)
  const cookieName = secure ? '__Host-wellness_session' : 'wellness_session'
  const cookie = (token, age) => `${cookieName}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}${secure ? '; Secure' : ''}`

  async function handle(req, res, next = () => { res.writeHead(404); res.end() }) {
    const pathname = new URL(req.url, 'http://localhost').pathname
    if (!pathname.startsWith('/api/')) return next()
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    function reply(status, data) {
      res.writeHead(status, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(data))
    }
    try {
      const now = Date.now()
      await store.purgeSessions(now)
      const token = (req.headers.cookie || '').split(';').map(part => part.trim()).find(part => part.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1) || ''
      const user = await store.sessionUser(hashToken(token), now)
      let body
      if (['POST', 'PUT', 'DELETE'].includes(req.method)) {
        if (!origins.includes(req.headers.origin) || req.headers['x-requested-with'] !== 'wellness') return reply(403, { error: 'Request origin is not allowed.' })
        if (!req.headers['content-type']?.startsWith('application/json')) return reply(415, { error: 'Expected JSON.' })
        if (req.body && typeof req.body === 'object') body = req.body
        else {
          const chunks = []
          let size = 0
          for await (const chunk of req) {
            size += chunk.length
            if (size > (pathname === '/api/data' ? 5 * 1024 * 1024 : 4096)) return reply(413, { error: 'Request is too large.' })
            chunks.push(chunk)
          }
          try { body = JSON.parse(Buffer.concat(chunks).toString()) }
          catch { return reply(400, { error: 'Invalid JSON.' }) }
        }
      }
      if (pathname === '/api/auth/session' && req.method === 'GET') return reply(200, { user: user || null })
      if (pathname === '/api/auth/logout' && req.method === 'POST') {
        await store.endSession(hashToken(token))
        res.setHeader('Set-Cookie', cookie('', 0))
        return reply(200, { ok: true })
      }
      if (['/api/auth/signup', '/api/auth/login'].includes(pathname) && req.method === 'POST') {
        const address = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress
        if (await store.noteAttempt(address, now) > 30) {
          res.setHeader('Retry-After', '900')
          return reply(429, { error: 'Too many sign-in attempts. Try again in 15 minutes.' })
        }
        const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
        const password = body?.password
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || typeof password !== 'string' || password.length < 12 || password.length > 128) return reply(400, { error: 'Enter a valid email and a password of 12–128 characters.' })
        const signup = pathname.endsWith('signup')
        const account = await store.findUser(email)
        const salt = signup || !account ? randomBytes(16).toString('hex') : account.salt
        const key = await deriveKey(password, salt, 64, { N: 131072, r: 8, p: 1, maxmem: 256 * 1024 * 1024 })
        if (signup && account) return reply(409, { error: 'Unable to create this account. Try signing in instead.' })
        if (!signup && (!account || !timingSafeEqual(key, Buffer.from(account.password_hash, 'hex')))) return reply(401, { error: 'Email or password is incorrect.' })
        const id = signup ? randomUUID() : account.id
        if (signup) {
          try { await store.createUser({ id, email, salt, password_hash: key.toString('hex') }) }
          catch (error) {
            if (duplicateAccount(error)) return reply(409, { error: 'Unable to create this account. Try signing in instead.' })
            throw error
          }
        }
        const session = randomBytes(32).toString('hex')
        await store.startSession(hashToken(token), hashToken(session), id, Date.now() + sessionAge * 1000)
        res.setHeader('Set-Cookie', cookie(session, sessionAge))
        return reply(signup ? 201 : 200, { user: { id, email } })
      }
      if (pathname === '/api/data') {
        if (!user) return reply(401, { error: 'Your session has expired. Sign in again before saving.' })
        const stored = await store.readHealth(user.id)
        if (req.method === 'GET') return reply(200, { data: stored ? JSON.parse(stored.data) : emptyData, version: stored?.version || 0, userId: user.id })
        if (req.method === 'PUT') {
          if (body?.userId !== user.id) return reply(403, { error: 'The signed-in account changed. Reload before saving.' })
          let data
          try { data = validateData(body?.data) }
          catch (error) { return reply(400, { error: error.message }) }
          if (!Number.isInteger(body.version) || body.version !== (stored?.version || 0)) return reply(409, { error: 'Data changed in another tab. Export your current copy, then reload before saving.' })
          const version = body.version + 1
          if (!await store.writeHealth(user.id, JSON.stringify(data), version, body.version)) return reply(409, { error: 'Data changed in another tab. Export your current copy, then reload before saving.' })
          return reply(200, { version })
        }
      }
      return reply(404, { error: 'API endpoint not found.' })
    } catch (error) {
      console.error('API request failed:', error.code || error.name)
      if (!res.headersSent) reply(500, { error: 'The server could not complete the request. Please try again.' })
      else res.end()
    }
  }
  return { handle, close: () => store.close() }
}
