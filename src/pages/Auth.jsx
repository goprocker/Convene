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
