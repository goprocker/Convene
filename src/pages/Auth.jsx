import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../supabase'
import { Nav } from '../App'

export default function Auth() {
  const [sp] = useSearchParams()
  const nav = useNavigate()
  const [signup, setSignup] = useState(sp.get('mode') === 'signup')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setMsg('')
    const { data, error } = signup
      ? await supabase.auth.signUp({ email, password: pw, options: { emailRedirectTo: window.location.origin + '/dashboard' } })
      : await supabase.auth.signInWithPassword({ email, password: pw })
    setBusy(false)
    if (error) return setMsg(error.message)
    if (signup && !data.session) return setMsg('Check your inbox to confirm your email, then sign in.')
    nav('/dashboard')
  }

  return (
    <>
      <Nav />
      <form className="card auth" onSubmit={submit}>
        <h1 style={{ fontSize: 36 }}>{signup ? 'Create account' : 'Welcome back'}</h1>
        <button type="button" className="btn ghost" style={{ marginTop: 16, width: '100%', justifyContent: 'center' }}
          onClick={async () => {
            const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin + '/dashboard' } })
            if (error) setMsg(error.message)
          }}>
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.2-8.5 2.2-6.3 0-11.6-4.2-13.5-10l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>
          Continue with Google
        </button>
        <div style={{ textAlign: 'center', color: 'var(--muted)', fontSize: 13, margin: '14px 0 0' }}>or use email</div>
        <label className="f">Email</label>
        <input className="inp" type="email" required value={email} onChange={e => setEmail(e.target.value)} />
        <label className="f">Password</label>
        <input className="inp" type="password" minLength={6} required value={pw} onChange={e => setPw(e.target.value)} />
        <button className="btn" style={{ marginTop: 18, width: '100%', justifyContent: 'center' }} disabled={busy}>
          {busy ? '…' : signup ? 'Sign up' : 'Sign in'}
        </button>
        {msg && <div className="msg">{msg}</div>}
        <p style={{ marginTop: 14, fontSize: 14 }}>
          {signup ? 'Have an account? ' : 'New here? '}
          <a href="#" onClick={e => { e.preventDefault(); setSignup(!signup) }}>{signup ? 'Sign in' : 'Create one'}</a>
        </p>
      </form>
    </>
  )
}
