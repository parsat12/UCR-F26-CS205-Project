import { useEffect, useState } from 'react'
import { request } from '../utils/api'
import { ThemeToggle } from '../context/ThemeContext'

export default function AuthGate({ children }) {
  const [user, setUser] = useState(undefined)
  const [guest, setGuest] = useState(() => sessionStorage.getItem('wellnessGuest') === '1')
  const [signup, setSignup] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    request('/api/auth/session').then(result => setUser(result.user)).catch(() => {
      setUser(null)
      setError('Cannot reach the account server. Run npm run dev, or continue in guest mode.')
    })
  }, [])

  async function logout() {
    setBusy(true)
    setError('')
    try {
      await request('/api/auth/logout', { method: 'POST', body: '{}' })
      setUser(null)
      setGuest(false)
      sessionStorage.removeItem('wellnessGuest')
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }

  if (user === undefined) return <p role="status" className="p-8">Checking session…</p>
  if (user || guest) return <>
    <div className="bg-white border-b px-4 py-3 flex flex-wrap gap-3 items-center justify-between">
      <span className="min-w-0 break-all">{user ? `Signed in as ${user.email}` : 'Guest mode — saved only in this browser'}</span>
      <div className="flex flex-wrap gap-2">
        <ThemeToggle />
        <button disabled={busy} onClick={user ? logout : () => { setGuest(false); sessionStorage.removeItem('wellnessGuest'); setError('') }}>{user ? 'Log out' : 'Sign in / Create account'}</button>
      </div>
      {error && <p role="alert" className="error w-full">{error}</p>}
    </div>
    {children(user)}
  </>

  return <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-slate-950 dark:to-indigo-950 p-4 flex items-center justify-center">
    <section className="panel w-full max-w-md space-y-5">
      <div className="flex justify-end"><ThemeToggle /></div>
      <h1 className="text-3xl font-bold">Mood & Wellness</h1>
      <h2>{signup ? 'Create your account' : 'Welcome back'}</h2>
      <p>Sign in to save your trackers to your personal account on this server.</p>
      <form className="space-y-4" onSubmit={async event => {
        event.preventDefault()
        const values = Object.fromEntries(new FormData(event.currentTarget))
        if (signup && values.password !== values.confirm) { setError('Passwords do not match.'); return }
        setBusy(true)
        setError('')
        try {
          const result = await request(`/api/auth/${signup ? 'signup' : 'login'}`, { method: 'POST', body: JSON.stringify({ email: values.email, password: values.password }) })
          setUser(result.user)
          setSignup(false)
          setGuest(false)
          sessionStorage.removeItem('wellnessGuest')
        } catch (err) { setError(err.message) }
        finally { setBusy(false) }
      }}>
        <label>Email<input name="email" type="email" autoComplete="username" maxLength={254} required /></label>
        <label>Password<input name="password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} minLength={12} maxLength={128} required /></label>
        <p className="text-sm">Use 12–128 characters.</p>
        {signup && <label>Confirm password<input name="confirm" type="password" autoComplete="new-password" minLength={12} maxLength={128} required /></label>}
        <button className="primary w-full" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}</button>
      </form>
      {error && <p role="alert" className="error">{error}</p>}
      <button className="w-full" disabled={busy} onClick={() => { setSignup(!signup); setError('') }}>{signup ? 'Already have an account? Log in' : 'Create a new account'}</button>
      <button className="w-full" disabled={busy} onClick={() => { setGuest(true); sessionStorage.setItem('wellnessGuest', '1'); setError('') }}>Continue as guest</button>
      <p className="text-sm">Existing browser logs remain in guest mode. You can copy them into your account from Data Management after signing in.</p>
    </section>
  </main>
}
