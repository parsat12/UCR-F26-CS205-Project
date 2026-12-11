import { DatabaseSync } from 'node:sqlite'
import { createClient } from '@supabase/supabase-js'

const schema = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, password_hash TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), expires INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS health_data (user_id TEXT PRIMARY KEY REFERENCES users(id), data TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE IF NOT EXISTS attempts (address TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL);
`

function check(error) {
  if (!error) return
  const failure = new Error(error.message)
  failure.code = error.code
  throw failure
}

export function openSqlite(database) {
  const db = new DatabaseSync(database)
  db.exec(schema)
  return {
    async purgeSessions(now) {
      db.prepare('DELETE FROM sessions WHERE expires <= ?').run(now)
    },
    async sessionUser(tokenHash, now) {
      return db.prepare('SELECT users.id, users.email FROM sessions JOIN users ON users.id = sessions.user_id WHERE token_hash = ? AND expires > ?').get(tokenHash, now) || null
    },
    async endSession(tokenHash) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash)
    },
    async noteAttempt(address, now) {
      db.prepare('DELETE FROM attempts WHERE expires <= ?').run(now)
      db.prepare('INSERT INTO attempts VALUES (?, 1, ?) ON CONFLICT(address) DO UPDATE SET count = count + 1').run(address, now + 15 * 60 * 1000)
      return db.prepare('SELECT count FROM attempts WHERE address = ?').get(address).count
    },
    async findUser(email) {
      return db.prepare('SELECT * FROM users WHERE email = ?').get(email) || null
    },
    async createUser(user) {
      db.prepare('INSERT INTO users VALUES (?, ?, ?, ?)').run(user.id, user.email, user.salt, user.password_hash)
    },
    async startSession(previousHash, tokenHash, userId, expires) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(previousHash)
      db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(tokenHash, userId, expires)
    },
    async readHealth(userId) {
      return db.prepare('SELECT data, version FROM health_data WHERE user_id = ?').get(userId) || null
    },
    async writeHealth(userId, data, version, expected) {
      const saved = db.prepare('INSERT INTO health_data VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, version = excluded.version WHERE health_data.version = ?').run(userId, data, version, expected)
      return saved.changes > 0
    },
    close() { db.close() },
  }
}

export function openSupabase(url, key) {
  if (!url || !key) throw new Error('Set SUPABASE_URL and SUPABASE_SECRET_KEY in .env. The key is the service role secret from the Supabase API settings.')
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  return {
    async purgeSessions(now) {
      check((await db.from('sessions').delete().lte('expires', now)).error)
    },
    async sessionUser(tokenHash, now) {
      const { data, error } = await db.from('sessions').select('users(id, email)').eq('token_hash', tokenHash).gt('expires', now).maybeSingle()
      check(error)
      return data?.users || null
    },
    async endSession(tokenHash) {
      check((await db.from('sessions').delete().eq('token_hash', tokenHash)).error)
    },
    async noteAttempt(address, now) {
      const { data, error } = await db.rpc('note_attempt', { p_address: address, p_now: now, p_expires: now + 15 * 60 * 1000 })
      check(error)
      return data
    },
    async findUser(email) {
      const { data, error } = await db.from('users').select('id, email, salt, password_hash').eq('email', email).maybeSingle()
      check(error)
      return data
    },
    async createUser(user) {
      check((await db.from('users').insert(user)).error)
    },
    async startSession(previousHash, tokenHash, userId, expires) {
      check((await db.from('sessions').delete().eq('token_hash', previousHash)).error)
      check((await db.from('sessions').insert({ token_hash: tokenHash, user_id: userId, expires })).error)
    },
    async readHealth(userId) {
      const { data, error } = await db.from('health_data').select('data, version').eq('user_id', userId).maybeSingle()
      check(error)
      return data
    },
    async writeHealth(userId, data, version, expected) {
      const { data: saved, error } = await db.rpc('save_health', { p_user_id: userId, p_data: data, p_version: version, p_expected: expected })
      check(error)
      return saved > 0
    },
    close() {},
  }
}
