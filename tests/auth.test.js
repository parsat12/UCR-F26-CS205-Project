import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { createApi } from '../server/api.js'
import { emptyData } from '../src/utils/data.js'

const origin = 'http://localhost:5173'
const password = 'a-test-password-only-123'

test('authentication protects account data, cookies, conflicts and logout', async t => {
  const api = createApi({ database: ':memory:' })
  const server = createServer(api.handle)
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => { server.closeAllConnections(); server.close(); api.close() })
  const url = `http://127.0.0.1:${server.address().port}`
  async function call(path, method = 'GET', body, cookie = '', extra = {}) {
    return fetch(url + path, { method, headers: { Origin: origin, 'X-Requested-With': 'wellness', 'Content-Type': 'application/json', Cookie: cookie, ...extra }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) })
  }
  assert.equal((await call('/api/data')).status, 401)
  assert.equal((await call('/api/auth/signup', 'POST', { email: 'bad', password })).status, 400)
  assert.equal((await call('/api/auth/signup', 'POST', { email: 'a@example.com', password }, '', { Origin: 'https://attacker.test' })).status, 403)
  assert.equal((await call('/api/auth/signup', 'POST', { email: 'a@example.com', password }, '', { 'X-Requested-With': '' })).status, 403)
  const signup = await call('/api/auth/signup', 'POST', { email: 'A@example.com', password })
  assert.equal(signup.status, 201)
  const cookie = signup.headers.get('set-cookie').split(';')[0]
  assert.match(signup.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/)
  const { user } = await signup.json()
  assert.equal(user.email, 'a@example.com')
  assert.equal((await call('/api/auth/signup', 'POST', { email: 'a@example.com', password })).status, 409)
  assert.equal((await call('/api/auth/login', 'POST', { email: user.email, password: 'wrong-password-123' })).status, 401)
  assert.equal((await call('/api/auth/login', 'POST', { email: 'absent@example.com', password })).status, 401)
  const data = { ...emptyData, waterGoal: 3000 }
  assert.equal((await call('/api/data', 'PUT', { data, version: 0, userId: user.id }, cookie)).status, 200)
  assert.equal((await call('/api/data', 'PUT', { data, version: 0, userId: user.id }, cookie)).status, 409)
  assert.equal((await call('/api/data', 'PUT', { data: { ...data, waterGoal: -1 }, version: 1, userId: user.id }, cookie)).status, 400)
  const otherSignup = await call('/api/auth/signup', 'POST', { email: 'b@example.com', password })
  const otherCookie = otherSignup.headers.get('set-cookie').split(';')[0]
  const other = await (await call('/api/data', 'GET', undefined, otherCookie)).json()
  assert.equal(other.data.waterGoal, 2000)
  assert.equal((await call('/api/data', 'PUT', { data, version: 0, userId: user.id }, otherCookie)).status, 403)
  const saved = await (await call('/api/data', 'GET', undefined, cookie)).json()
  assert.equal(saved.data.waterGoal, 3000)
  await call('/api/auth/logout', 'POST', {}, cookie)
  assert.equal((await call('/api/data', 'GET', undefined, cookie)).status, 401)
  const login = await call('/api/auth/login', 'POST', { email: user.email, password })
  assert.equal(login.status, 200)
  const newCookie = login.headers.get('set-cookie').split(';')[0]
  assert.notEqual(newCookie, cookie)
  assert.equal((await (await call('/api/data', 'GET', undefined, newCookie)).json()).data.waterGoal, 3000)
})

test('rate limits excessive authentication attempts', async t => {
  const api = createApi({ database: ':memory:', secure: true })
  const server = createServer(api.handle)
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => { server.closeAllConnections(); server.close(); api.close() })
  for (let index = 0; index < 31; index++) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/auth/login`, { method: 'POST', headers: { Origin: origin, 'X-Requested-With': 'wellness', 'Content-Type': 'application/json' }, body: '{}' })
    assert.equal(response.status, index < 30 ? 400 : 429)
  }
})

import { mkdtempSync, unlinkSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

test('accounts persist after restart, passwords are hashed, sessions expire', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'wellness-auth-test-'))
  const database = join(directory, 'test.sqlite')
  let api = createApi({ database, secure: true })
  let server = createServer(api.handle)
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  let url = `http://127.0.0.1:${server.address().port}`
  let cookie
  try {
    const response = await fetch(url + '/api/auth/signup', { method: 'POST', headers: { Origin: origin, 'X-Requested-With': 'wellness', 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'persistent@example.com', password }) })
    assert.equal(response.status, 201)
    assert.match(response.headers.get('set-cookie'), /^__Host-wellness_session=.*; Secure$/)
    cookie = response.headers.get('set-cookie').split(';')[0]
    await response.json()
    server.closeAllConnections()
    await new Promise(resolve => server.close(resolve))
    api.close()
    api = createApi({ database, secure: true })
    server = createServer(api.handle)
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
    url = `http://127.0.0.1:${server.address().port}`
    const session = await (await fetch(url + '/api/auth/session', { headers: { Cookie: cookie } })).json()
    assert.equal(session.user.email, 'persistent@example.com')
    const inspected = new DatabaseSync(database)
    const user = inspected.prepare('SELECT * FROM users').get()
    assert.notEqual(user.password_hash, password)
    assert.equal(user.password_hash.length, 128)
    assert.equal(user.salt.length, 32)
    const storedToken = inspected.prepare('SELECT token_hash FROM sessions').get().token_hash
    assert.notEqual(storedToken, cookie.split('=')[1])
    inspected.prepare('UPDATE sessions SET expires = 0').run()
    inspected.close()
    assert.equal((await fetch(url + '/api/data', { headers: { Cookie: cookie } })).status, 401)
  } finally {
    server.closeAllConnections()
    await new Promise(resolve => server.close(resolve))
    api.close()
    unlinkSync(database)
    rmdirSync(directory)
  }
})
